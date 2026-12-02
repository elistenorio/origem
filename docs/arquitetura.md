# Arquitetura

O Origem tem duas aplicações separadas: o frontend em Next.js, publicado na Vercel, e o backend em Express, publicado no Render. Elas conversam só por uma API REST em JSON, sob `/api`. Os dados ficam num PostgreSQL no Supabase, acessado pelo Prisma, e o Redis (Key Value do Render) guarda o cache da vitrine.

```
Navegador (frontend Next.js, Vercel)
   │  requisições HTTP com JSON; o cookie do login vai junto
   ▼
API Express (backend, Render) ───► Redis (cache da vitrine)
   │
   ▼  Prisma
PostgreSQL (Supabase)
```

## Frontend

As telas buscam os dados no navegador, sempre pelo mesmo caminho:

```
componente → hook useApi → service (src/services/<recurso>.service.ts) → api (axios) → backend
```

- O `useApi` devolve `data`, `loading`, `error` e `recarregar`, e cada tela trata os estados de carregando, erro e vazio.
- Só os services fazem requisições. Eles usam a instância do axios em `src/services/api.ts`, que:
  - pega o endereço do backend de `NEXT_PUBLIC_API_URL` (sem ela, `http://localhost:3001/api`);
  - envia o cookie do login em toda requisição (`withCredentials: true`);
  - transforma todo erro em `ApiError`, com a mensagem que o backend mandou. Sem resposta do servidor, a mensagem é "Não foi possível conectar ao servidor.".
- As áreas do comprador, do artesão e do admin usam o `RequireAuth`, que só evita mostrar a tela para quem não tem o perfil certo. A proteção de verdade é a do backend (401 e 403).

## Backend em camadas

| Camada | Pasta | O que faz |
|---|---|---|
| Rota | `src/application/routes/` | Define o endpoint (ex.: `POST /pedidos`) e quais middlewares rodam antes do controller |
| Middleware | `src/middleware/` | Confere o login e o perfil e trata os erros |
| Controller | `src/application/controllers/` | Lê a requisição, valida a entrada (400 se algo estiver errado), chama o service e devolve a resposta com o status certo |
| Service | `src/infrastructure/services/` | Aplica as regras de negócio e lança `AppError` quando algo não pode ser feito |
| Repository | `src/infrastructure/repositories/` | Consulta e grava no banco pelo Prisma, sem regra de negócio |
| Cache | `src/infrastructure/cache/` | Guarda no Redis as respostas da vitrine |
| Banco | `prisma/schema.prisma` | Tabelas, relações e migrations do PostgreSQL |

O controller não usa o Prisma, e o repository não tem regra de negócio. O que é usado por várias camadas fica em `src/shared/`: variáveis de ambiente (`env.ts`), `AppError`, JWT, cookie, funções de validação, paginação e os tipos do contrato da API, iguais aos de `frontend/src/types/`.

### Exemplo: criação de um pedido (`POST /pedidos`)

1. **Rota** (`pedidos.routes.ts`): usa o `optionalAuthMiddleware`, porque visitante também pode comprar. Se houver login, o usuário fica em `req.user` e o pedido é ligado à conta.
2. **Controller** (`pedidos.controller.ts`, `criar`): a função `lerPedido` confere o corpo da requisição. Precisa ter pelo menos uma peça com quantidade inteira, nome e e-mail válido do comprador, CEP com 8 números, modalidade de frete, forma de pagamento e parcelas de 1 a 12. Se algo faltar, responde 400 `VALIDATION`. Se estiver tudo certo, chama o service e responde 201 com o pedido criado.
3. **Service** (`pedidos.service.ts`, `criar`):
   - junta numa linha só a mesma peça repetida no carrinho;
   - busca as peças publicadas no banco: preço, título e artesão vêm de lá, nunca do frontend;
   - confere o estoque (409 `OUT_OF_STOCK`) e recalcula o frete pelo CEP, porque o frontend só escolhe PAC ou SEDEX;
   - calcula o subtotal e o total e pede ao repository para gravar;
   - depois de gravar, limpa o cache da vitrine e, com login, esvazia o carrinho salvo na conta.
4. **Repository** (`pedidos.repository.ts`, `criarComBaixaDeEstoque`): numa transação do Prisma, baixa o estoque de cada peça com um `updateMany` que só altera a linha se ainda houver estoque (`estoque >= quantidade`). Depois cria o pedido com os itens e o primeiro evento ("Pedido recebido"). Se outra compra levou a última unidade nesse meio-tempo, a transação é desfeita, nada é gravado e o service responde 409.
5. **Banco**: o pedido fica nas tabelas `Pedido`, `ItemPedido` e `EventoPedido`, e o estoque novo em `Produto`.

### Middlewares

- `authMiddleware`: protege as rotas que exigem login. Lê o JWT do cookie httpOnly `token` e confere a assinatura. Sem token, ou com token inválido ou expirado, responde 401 `UNAUTHORIZED`. Também confere no banco se a conta existe e não está suspensa (403 `FORBIDDEN`). Se estiver tudo certo, coloca `{ id, perfil }` em `req.user`.
- `optionalAuthMiddleware`: para rotas abertas a visitantes, como `POST /pedidos`. Preenche `req.user` se houver um token válido e nunca responde 401.
- `roleMiddleware(perfis)`: vem depois do `authMiddleware` e libera só os perfis da lista. Por exemplo, todas as rotas `/admin` usam `roleMiddleware(["admin"])`. Perfil errado recebe 403 `FORBIDDEN`.
- Quem é dono do recurso é conferido no service: por exemplo, só o comprador do pedido ou o admin pode cancelá-lo.
- `errorHandler`: todo erro passado com `next(err)` termina aqui e vira a resposta de erro padrão. JSON mal formado no corpo vira 400 `VALIDATION`. Erro inesperado vira 500 `INTERNAL` e fica registrado no log, sem mostrar detalhes ao cliente.
- `notFoundHandler`: rota que não existe responde 404 `NOT_FOUND`, no mesmo formato.

### Respostas e erros

Toda resposta é JSON. Listas vêm paginadas, no formato `{ items, page, pageSize, total }`. Todo erro tem o mesmo formato:

```json
{ "error": { "code": "OUT_OF_STOCK", "message": "Estoque insuficiente para \"Jarro Tradicional\"." } }
```

| Status | `code` | Quando |
|---|---|---|
| 400 | `VALIDATION` | Dado inválido ou faltando |
| 401 | `UNAUTHORIZED` | Sem login, ou sessão inválida |
| 403 | `FORBIDDEN` | Perfil errado, conta suspensa ou recurso de outra pessoa |
| 404 | `NOT_FOUND` | Recurso ou rota que não existe |
| 409 | `CONFLICT` | Ação que não vale mais no estado atual (ex.: cancelar um pedido já enviado) |
| 409 | `OUT_OF_STOCK` | Estoque insuficiente |
| 500 | `INTERNAL` | Erro inesperado |

Os services lançam `AppError(status, code, message)`, e o `errorHandler` monta a resposta. No frontend, o interceptor do `api.ts` transforma essa resposta em `ApiError`, e a tela mostra a `message`.

## Cache

- **Onde:** `GET /produtos` (lista da vitrine e do catálogo, com os filtros) e `GET /produtos/:id` (detalhe da peça). O `produtos.service.ts` passa as duas consultas pelo `produtosCache.comCache`.
- **Como funciona:** a primeira consulta vai ao banco e guarda a resposta no Redis por 5 minutos. As seguintes, com os mesmos filtros, saem do Redis. O cabeçalho `X-Cache` da resposta mostra de onde ela veio: `MISS` (banco) ou `HIT` (Redis). Dá para ver na aba Network do navegador.
- **Quando é limpo:** sempre que muda algo que aparece na vitrine, o service chama `produtosCache.invalidar()` depois de gravar. Isso acontece quando:
  - um pedido é criado ou cancelado, porque o estoque muda;
  - o artesão edita ou exclui uma peça, ou muda o estoque ou a visibilidade dela;
  - o artesão atualiza o perfil;
  - a curadoria decide sobre uma peça ou um artesão;
  - o admin suspende ou reativa um artesão.

  As chaves levam um número de versão (`produtos:v3:lista:...`), e limpar é somar 1 nessa versão. As consultas seguintes procuram chaves novas e vão ao banco, e as antigas expiram sozinhas.
- **Opcional:** sem `REDIS_URL`, ou com o Redis fora do ar, a API continua funcionando, indo direto ao banco.
- **Por quê:** a vitrine é a parte mais acessada do site, inclusive por visitantes sem login. A mesma lista e o mesmo detalhe são pedidos muitas vezes, e as peças mudam bem menos do que são lidas. Com o cache, essas leituras não repetem a consulta ao banco a cada visita. E, como o cache é limpo a cada mudança, o comprador não vê estoque nem preço desatualizados.

## Decisões de arquitetura (ADRs)

As decisões de arquitetura ficam registradas em [`adr/`](adr/), uma por arquivo, com o contexto, a decisão, as alternativas descartadas, as consequências e como verificar cada uma.

| ADR | Decisão | Status |
|---|---|---|
| [ADR-001](adr/adr-001-adotar-baixa-de-estoque-atomica-com-atualizacao-condicional-dentro-de-uma-transacao.md) | Baixa de estoque atômica, com atualização condicional dentro de uma transação | Proposta |
| [ADR-002](adr/adr-002-adotar-cache-redis-como-modelo-de-leitura-da-vitrine-cqrs-leve.md) | Cache Redis como modelo de leitura da vitrine (CQRS leve) | Proposta |
| [ADR-003](adr/adr-003-isolar-o-controle-de-acesso-em-uma-camada-de-middlewares-de-autenticacao-e-perfil.md) | Controle de acesso isolado em uma camada de middlewares de autenticação e perfil | Proposta |
| [ADR-004](adr/adr-004-centralizar-as-regras-de-acessibilidade-da-interface-numa-camada-de-tema-compartilhada.md) | Regras de acessibilidade da interface centralizadas numa camada de tema compartilhada | Aceita |
| [ADR-005](adr/adr-005-isolar-as-regras-de-negocio-na-camada-de-services-com-acesso-a-dados-e-cache-em-camadas-substituiveis-nos-testes.md) | Regras de negócio na camada de services, com acesso a dados e cache substituíveis nos testes | Aceita |
| [ADR-006](adr/adr-006-adotar-arquitetura-em-camadas-com-validacao-dupla-e-curadoria-obrigatoria-para-pecas.md) | Arquitetura em camadas com validação dupla e curadoria obrigatória para peças | Aceita |
| [ADR-007](adr/adr-007-separar-cliente-e-servidor-com-frontend-nextjs-no-navegador-e-api-rest-express-como-unica-fonte-de-dados-e-regras.md) | Cliente e servidor separados: frontend Next.js no navegador e API REST Express como única fonte de dados e regras | Proposta |

## Testes

Os testes unitários do backend ficam em `backend/tests/` e rodam com Jest (`npm test`). Eles cobrem as regras de negócio dos services (pedidos, avaliações, login e cadastro), as validações dos controllers e os middlewares de autenticação, perfil e erros. Cada `describe` leva o ID do caso do plano de testes (ex.: "TC09 - Quantidade em estoque fora da faixa permitida (HU-030, Cenários 3 e 4)"), para a saída do `npm test` mostrar os mesmos casos do documento. O banco não é usado: o service roda de verdade e o repository e o cache são trocados por funções falsas com `jest.mock`, que devolvem o que cada teste precisa. Assim o teste verifica só a regra de negócio. Disputas reais entre duas compras pela mesma peça dependem do banco e ficam para testes de integração. O teste do ADR-003 (`npm run test:acesso`) é diferente: chama a API já ligada, com o seed aplicado.

Os testes do frontend ficam em `frontend/tests/` e também rodam com Jest (`npm test`), configurado pelo `next/jest`, que usa o compilador do próprio Next para ler TypeScript. Eles cobrem o que no frontend é regra e não tela: o store do carrinho (somar a mesma peça sem duplicar a linha, limitar a quantidade ao estoque, remover e recalcular os totais) e as validações dos formulários de checkout, de peça e de perfil, além de funções auxiliares. Os casos do plano de testes seguem o mesmo padrão do backend (ex.: "TC37 - Quantidade acima do estoque ao adicionar e ao alterar (HU-016, Cenário 3, e HU-017, Cenário 3)"). Os testes rodam no Node, sem navegador: o `tests/setup-env.ts` cria um `localStorage` em memória para o `persist` do carrinho funcionar. Os componentes de tela ainda não têm teste; o que depende deles (por exemplo, a mensagem de carrinho vazio no checkout) é verificado nos testes de sistema.
