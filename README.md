# Origem

## Descrição
**Origem** é uma aplicação web full stack que conecta artesãos e produtores criativos a compradores. A plataforma inclui vitrine do comprador (busca, filtros, perfil do artesão, carrinho, avaliações), painel do artesão (catálogo, estoque, pedidos), painel administrativo e indicadores de venda.

Projeto Integrador 2026.2 (CESAR School), disciplina de Desenvolvimento Web. Branch principal: `main`.

**Fase atual — Avaliação 2:** backend real (Node.js + Express + Prisma + PostgreSQL), com autenticação JWT em cookie, cache com Redis e Swagger. O frontend busca todos os dados nele: login e cadastro, vitrine, pedidos (com o andamento pelo admin), Minha conta, área do artesão e curadoria.

## Problema de Negócio

Artesãos e produtores criativos têm pouca visibilidade digital, dependem de intermediários e enfrentam gestão precária de catálogo, pedidos e estoque. O Origem cria um canal direto entre essa produção e os compradores, destacando origem, técnica e o impacto de comprar de quem faz.

## Integrantes
- Aguinaldo Anselmo da Costa Neto
- Caliel Feijó de Melo Silva
- Elis Maidi Tenório Chaprão
- Eulália Regina Silva de Albuquerque
- Giulia Marianna Ferreira
- Sarah Cyrne Ferreira

## Tecnologias utilizadas

**Frontend (em `frontend/`)**
- [Next.js 16](https://nextjs.org) (App Router) com React 19 e React Compiler
- TypeScript
- [Chakra UI v3](https://chakra-ui.com): componentes, tema, recipes e tokens de cor do Origem (`frontend/src/theme`)
- [Axios](https://axios-http.com): requisições ao backend, numa instância única em `src/services/api.ts`
- [Zustand](https://zustand.docs.pmnd.rs): estado global no navegador (carrinho, usuário logado e preferências de cookies)
- React Icons
- ESLint
- Testes unitários com [Jest](https://jestjs.io), configurado pelo `next/jest`
- Tailwind CSS (instalado pela stack da disciplina; os estilos das telas são feitos com Chakra UI)

**Backend (em `backend/`)**
- Node.js + Express + TypeScript
- [Prisma](https://www.prisma.io) com PostgreSQL (Docker no ambiente local; Supabase em produção)
- Autenticação com JWT (`jsonwebtoken`) em cookie httpOnly, senhas com `bcryptjs`
- `cors` e `cookie-parser`
- Cache com [Redis](https://redis.io) (`redis`) em `GET /produtos` e `GET /produtos/:id`: Docker no ambiente local; Key Value do Render em produção
- Documentação da API com Swagger (`swagger-ui-express`), em `/api/docs`
- Testes unitários com [Jest](https://jestjs.io) e `ts-jest`

## Arquitetura

O frontend (Next.js, na Vercel) e o backend (Express, no Render) são aplicações separadas, que conversam só por uma API REST em JSON. No frontend, as telas buscam os dados por uma camada de services (componente → hook → service → axios). O backend é organizado em camadas (rota → controller → service → repository), guarda os dados num PostgreSQL (Supabase) pelo Prisma e usa o Redis como cache da vitrine.

Explicação completa, com o exemplo de um pedido passando pelas camadas, em [`docs/arquitetura.md`](docs/arquitetura.md).

## Como executar localmente

Pré-requisitos: [Node.js](https://nodejs.org) 22 (a versão fixada no `package.json` do frontend e do backend, a mesma usada na Vercel e no Render) e Git.

```bash
git clone https://github.com/elistenorio/origem.git
cd origem/frontend
npm install
npm run dev
```

Acesse http://localhost:3000. O site busca tudo no backend: suba o backend antes (seção [Backend](#backend), abaixo).

Outros comandos (dentro de `frontend/`):

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção (gera os tipos do tema antes, via `prebuild`) |
| `npm run start` | Roda o build de produção |
| `npm run lint` | Verifica o código com ESLint |
| `npm test` | Testes unitários (Jest) do carrinho e das validações dos formulários, sem precisar do backend |
| `npm run test:coverage` | Os mesmos testes, com a cobertura por arquivo (relatório em `frontend/coverage/`) |
| `npm run typegen` | Regenera os tipos do tema do Chakra (rodar depois de mudar `src/theme/`) |

### Backend

Pré-requisitos: Node.js e [Docker](https://www.docker.com) (para o PostgreSQL local).

```bash
cd origem/backend
npm install
cp .env.example .env          # preencha (veja "Variáveis de ambiente")
docker compose up -d          # PostgreSQL (porta 5434) e Redis (porta 6380)
npm run prisma:migrate        # cria as tabelas
npm run prisma:seed           # carrega os dados de exemplo
npm run dev                   # API em http://localhost:3001/api
```

O frontend usa `http://localhost:3001/api` por padrão. Para outro endereço, defina `NEXT_PUBLIC_API_URL` em `frontend/.env.local`.

Contas criadas pelo seed (senha de todas: `Origem@123`, só para desenvolvimento):

| Perfil | E-mail |
|---|---|
| Comprador | `ana.beatriz@email.com` (também `pedro.h@`, `luana.souza@`, `julia.rocha@email.com`) |
| Comprador suspenso | `joao.silva@email.com` (login recusado) |
| Artesão | `joaozinho@email.com` (um usuário por artesão, com o e-mail do perfil) |
| Administrador | `admin@origem.com` |

Outros comandos (dentro de `backend/`):

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento (reinicia ao salvar) |
| `npm run build` / `npm run start` | Compila para `dist/` e roda o build |
| `npm run prisma:migrate` | Cria/aplica migrations no banco local |
| `npm run prisma:deploy` | Aplica as migrations em produção |
| `npm run prisma:seed` | Apaga os dados e recarrega o seed |
| `npm run prisma:studio` | Interface para ver o banco |
| `npm test` | Testes unitários (Jest), sem precisar do banco: lista cada caso do plano de testes com ✓ ou ✕ |
| `npm run test:coverage` | Os mesmos testes, com a cobertura por arquivo (relatório em `backend/coverage/`) |
| `npm run test:acesso` | Teste do ADR-003 (controle de acesso), contra a API ligada e com o seed aplicado |

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Na Vercel, sim | Endereço do backend + `/api`. Sem ela, o frontend usa o backend local (`http://localhost:3001/api`). |

Modelo em [`frontend/.env.example`](frontend/.env.example). Para usar, copie para `frontend/.env.local`. Nunca coloque credenciais reais no `.env.example`.

**Backend** (modelo em [`backend/.env.example`](backend/.env.example), copiar para `backend/.env`):

| Variável | Obrigatória | Descrição |
|---|---|---|
| `DATABASE_URL` | Sim | Conexão do app com o PostgreSQL. No Supabase: pooler, porta 6543, com `?pgbouncer=true` |
| `DIRECT_URL` | Sim | Conexão direta usada pelas migrations. No Supabase: porta 5432. Local: igual à `DATABASE_URL` |
| `JWT_SECRET` | Sim | Segredo para assinar os tokens |
| `FRONTEND_URL` | Sim | Endereço exato do frontend, liberado no CORS (local: `http://localhost:3000`) |
| `PORT` | Não | Porta da API (padrão 3001) |
| `NODE_ENV` | Não | `production` no Render: o cookie passa a ir com `secure` e `sameSite=none` |
| `REDIS_URL` | Não | Redis do cache (local: `redis://localhost:6380`). Vazia = API sem cache |

## Funcionalidades implementadas

Todos os dados das telas vêm do backend.

**Comprador**
- Vitrine (home) com peças e artesãos em destaque
- Catálogo com busca e filtros (categoria, técnica, material, região, preço, disponibilidade) e ordenação
- Detalhe do produto e perfil do artesão com suas peças
- Carrinho (alterar quantidade, remover, calcular frete) e checkout com simulação de compra. Com login, o carrinho fica salvo na conta (`/carrinho`): o que foi colocado como visitante é somado no login, e o checkout já vem com nome, e-mail, telefone e endereço da conta
- Meus pedidos (acompanhar, cancelar e avaliar) e Minha conta
- Login e cadastro de comprador ligados ao backend (JWT em cookie): o cabeçalho mostra quem está logado, "Sair" encerra a sessão e as áreas do comprador (`/minha-conta`, `/pedidos`), do artesão (`/artesao/*`) e do admin (`/admin/*`) pedem login com o perfil certo. O cadastro de artesão (`/cadastro/artesao`) também usa a API (`POST /usuarios/artesao`): o perfil entra em análise e passa pela curadoria antes de aparecer na vitrine

**Artesão**
- Dashboard, meu perfil, meu catálogo (adicionar, editar e ocultar peças, com o parecer da curadoria), estoque e pedidos com as peças dele

**Administrador**
- Início, gestão da plataforma, curadoria, acompanhamento, indicadores e visão geral

**Institucional e ajuda**
- Sobre, newsletter, páginas de ajuda (como comprar, entregas e frete, formas de pagamento, trocas e devoluções, perguntas frequentes), termos de uso, política de privacidade e política de cookies

## Rotas da API
Endpoints, métodos, parâmetros, exemplos de resposta e erros em [`docs/api.md`](docs/api.md). Com o backend rodando, a documentação interativa (Swagger) fica em `/api/docs`.

## Deploy
Banco no Supabase, backend no Render (`render.yaml`) e frontend na Vercel. Passo a passo em [`docs/deploy.md`](docs/deploy.md).

- Site: https://origem-nine.vercel.app
- API: https://origem-backend.onrender.com/api
- Documentação da API (Swagger): https://origem-backend.onrender.com/api/docs

## Evidências
- Declaração de uso de IA: [`docs/uso-de-ia.md`](docs/uso-de-ia.md)
- Testes unitários do backend (`npm test`, 02/12/2026): 136 testes, todos passando, com os casos TC01, TC02, TC05, TC07, TC09, TC23, TC24, TC25, TC39, TC40, TC42, TC43, TC44, TC45, TC48, TC50 e TC51 do plano de testes. Os 2 defeitos registrados em 23/11 (estoque 1000 aceito, TC09, HU-030, e senha sem caractere especial aceita, TC25, HU-001) foram corrigidos e os testes deles passam. Cobertura de ramificações do `pedidos.service.ts`: 82%.
- Testes unitários do frontend (`npm test`, 02/12/2026): 68 testes, todos passando, com os casos TC36, TC37, TC38, TC40 (passo 1) e TC48 do plano de testes. Cobertura de linhas de 100% no `cartStore.ts` e nos utils testados.
- Banco de dados: os dados ficam num PostgreSQL no Supabase, acessado pelo Prisma (16 tabelas em `backend/prisma/schema.prisma`, criadas pelas 10 migrations de `backend/prisma/migrations/`, aplicadas pelo Render a cada deploy com `prisma migrate deploy`). Os dados iniciais vêm do `prisma/seed.ts`. Para conferir a persistência no site publicado: faça um pedido, recarregue a página e veja o pedido em "Meus pedidos" e o estoque da peça já descontado.
- Cache: aplicado em `GET /produtos` e `GET /produtos/:id`, a vitrine e o detalhe da peça, que são as rotas mais acessadas. Onde, como funciona e por quê em [`docs/arquitetura.md`](docs/arquitetura.md#cache). Conferido no backend publicado em 02/12/2026: abrindo https://origem-backend.onrender.com/api/produtos duas vezes, o cabeçalho `X-Cache` veio `MISS` na primeira resposta (consulta ao banco) e `HIT` na segunda (resposta do Redis). Dá para ver na aba Network do navegador.
- Decisões de arquitetura: 7 ADRs em [`docs/adr/`](docs/adr/), listados em [`docs/arquitetura.md`](docs/arquitetura.md#decisões-de-arquitetura-adrs).

### Ambiente publicado

Testes feitos em 02/12/2026 em https://origem-nine.vercel.app, com a API em https://origem-backend.onrender.com.

**Fluxo do comprador**

| Etapa | Resultado | Print |
|---|---|---|
| Vitrine (home) | Peças em destaque carregadas da API | ![Vitrine](docs/evidencias/01-vitrine.png) |
| Busca por "renda" no catálogo | 2 peças encontradas (Renda Renascença e Toalha de Renda) | ![Busca](docs/evidencias/02-busca.png) |
| Filtro de categoria e ordenação | Cerâmica e Barro: 4 peças; "Menor preço" ordena de R$ 98,00 a R$ 557,00 | ![Filtros](docs/evidencias/03-filtros.png) |
| Carrinho como visitante e frete | Toalha de Renda (R$ 389,90) + PAC (R$ 18,90) = R$ 408,80, com a opção SEDEX (R$ 27,50) | ![Carrinho](docs/evidencias/04-carrinho.png) |
| Checkout logado como comprador | O carrinho do visitante foi mantido e o checkout veio com nome, telefone, e-mail e endereço da conta | ![Checkout](docs/evidencias/05-checkout.png) |
| Pedido finalizado (Pix) | Pedido #10497 (Renda Renascença + PAC = R$ 575,90), status Processando, em Meus pedidos | ![Pedido](docs/evidencias/06-meus-pedidos.png) |

**Login por perfil e painéis**

| Perfil | Resultado | Print |
|---|---|---|
| Comprador (`ana.beatriz@email.com`) | Minha conta com dados, endereço e pedidos. Ao abrir `/artesao/dashboard` ou `/admin`, aparece "Esta área não é do seu perfil" | ![Acesso negado](docs/evidencias/07-acesso-negado.png) |
| Artesã (`nara.azevedo@email.com`) | O pedido #10497 aparece em Pedidos e como "Novo pedido recebido" no Início; a Renda Renascença ficou Esgotada (0 un.) no estoque | ![Artesã](docs/evidencias/08-painel-artesao.png) |
| Administrador (`admin@origem.com`) | Início com 2 pedidos hoje e R$ 575,90 em vendas do mês; o #10497 aparece em Acompanhamento com o próximo passo "Marcar como separado" | ![Admin](docs/evidencias/09-painel-admin.png) |

**Persistência no banco (Supabase).** O pedido #10497 criado no site está na tabela `Pedido` do Supabase (`id` 10497, `status` processando, `criadoEm` 2026-12-02 23:25:33 UTC, que é 20:25 em Brasília). A mesma compra baixou o estoque da peça para 0, o que aparece no painel da artesã.

![Pedido no Supabase](docs/evidencias/10-supabase-pedido.png)

**Cache (Redis), medição detalhada.** Onde age e por quê: item "Cache" acima e [ADR-002](docs/adr/adr-002-adotar-cache-redis-como-modelo-de-leitura-da-vitrine-cqrs-leve.md) (o backend fica no Render, nos EUA, e o banco no Supabase, em São Paulo; o Redis evita essa ida ao banco). Medição na API publicada (02/12/2026):

| Requisição | 1ª vez (MISS) | Repetida (HIT) |
|---|---|---|
| `GET /api/produtos?busca=bordado&ordenar=maior_preco` | 3.369 ms | 222 ms e 213 ms |
| `GET /api/produtos?busca=ceramica&ordenar=menor_preco&page=2` | 3.013 ms | 260 ms |
| `GET /api/produtos/p1` | 1.673 ms | 212 ms |
| `GET /api/produtos/p2` | 1.652 ms | 209 ms |

Depois da compra do pedido #10497, a primeira leitura de `GET /api/produtos/p4` voltou `MISS` (1.030 ms, já com estoque 0) e a seguinte `HIT` (226 ms): a compra zerou o cache, como previsto na ADR-002.

No print abaixo, a resposta de `GET /api/produtos?busca=vaso&pageSize=7` veio do Redis (`X-Cache: HIT`).

Cenário da ADR-002 (50 requisições simultâneas a `GET /api/produtos?categoria=tecidos-bordados`, todas `HIT`): p95 de 815 ms na primeira rodada e 513 ms na segunda, dentro da meta de 1 s.

![Cache](docs/evidencias/11-cache.png)
