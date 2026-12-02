import type { Produto } from "./produto"

// Carrinho: Zustand + localStorage (store/cartStore.ts). Com login, ele também fica salvo no backend
// (GET/PUT/DELETE /carrinho), sincronizado pelo hook useCarrinhoSync.
// Totais e contagem são calculados a partir dos itens, não guardados.
export type ItemCarrinho = {
  produto: Produto
  quantidade: number
}

// GET e PUT /carrinho
export type Carrinho = {
  itens: ItemCarrinho[]
}

// PUT /carrinho: o carrinho inteiro, só com a peça e a quantidade.
export type SalvarCarrinhoInput = {
  itens: { produtoId: string; quantidade: number }[]
}
