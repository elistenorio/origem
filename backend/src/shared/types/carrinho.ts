// Contrato do carrinho: o mesmo formato de frontend/src/types/carrinho.ts.
import type { Produto } from "./produto"

export type ItemCarrinho = {
  produto: Produto
  quantidade: number
}

// GET e PUT /carrinho
export type Carrinho = {
  itens: ItemCarrinho[]
}

// PUT /carrinho: a tela manda o carrinho inteiro (só a peça e a quantidade).
export type SalvarCarrinhoInput = {
  itens: { produtoId: string; quantidade: number }[]
}

// Mais linhas que isso não é um carrinho de verdade (protege o banco de corpos enormes).
export const CARRINHO_MAXIMO_ITENS = 50
