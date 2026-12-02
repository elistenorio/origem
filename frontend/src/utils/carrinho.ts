import type { ItemCarrinho, SalvarCarrinhoInput } from "@/types/carrinho"

type LinhaCarrinho = SalvarCarrinhoInput["itens"][number]

/** Itens do store no formato do PUT /carrinho (só a peça e a quantidade). */
export function paraLinhas(itens: ItemCarrinho[]): LinhaCarrinho[] {
  return itens.map((item) => ({ produtoId: item.produto.id, quantidade: item.quantidade }))
}

/**
 * Junta o carrinho salvo no backend com o que a pessoa montou como visitante, no momento do login.
 * Primeiro as peças salvas, depois as novas. Peça nos dois soma as quantidades (o backend limita ao estoque).
 * Só vale no login: o carrinho do navegador é esvaziado no logout, então aqui ele só tem o que foi
 * adicionado sem conta. Ao recarregar a página logado não há junção (vale o carrinho salvo).
 */
export function juntarCarrinhos(salvo: ItemCarrinho[], visitante: ItemCarrinho[]): LinhaCarrinho[] {
  const quantidades = new Map<string, number>()
  for (const item of [...salvo, ...visitante]) {
    quantidades.set(item.produto.id, (quantidades.get(item.produto.id) ?? 0) + item.quantidade)
  }
  return [...quantidades].map(([produtoId, quantidade]) => ({ produtoId, quantidade }))
}
