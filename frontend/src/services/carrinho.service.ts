import { api } from "./api"
import type { Carrinho, SalvarCarrinhoInput } from "@/types/carrinho"

// Carrinho salvo no backend. Todas as rotas exigem login (cookie); sem login o carrinho fica só no navegador.
export const carrinhoService = {
  /** GET /carrinho: carrinho salvo do usuário, com as peças atualizadas (preço, estoque). */
  async obter() {
    const response = await api.get<Carrinho>("/carrinho")
    return response.data
  },

  /** PUT /carrinho: grava o carrinho inteiro e devolve como ficou (peças fora da vitrine saem). */
  async salvar(itens: SalvarCarrinhoInput["itens"]) {
    const response = await api.put<Carrinho>("/carrinho", { itens })
    return response.data
  },
}
