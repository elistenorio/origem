import type { Carrinho, ItemCarrinho, SalvarCarrinhoInput } from "../../shared/types/carrinho"
import { carrinhoRepository } from "../repositories/carrinho.repository"
import { produtosRepository } from "../repositories/produtos.repository"

type LinhaCarrinho = SalvarCarrinhoInput["itens"][number]

// A quantidade fica entre 1 e o estoque da peça (mesma regra do cartStore do frontend).
// Peça esgotada continua no carrinho com 1 unidade: o checkout é que recusa (409 OUT_OF_STOCK).
const limitar = (quantidade: number, estoque: number) => Math.min(Math.max(quantidade, 1), Math.max(estoque, 1))

/**
 * Junta as linhas com as peças publicadas, na ordem recebida.
 * Peça que saiu da vitrine (ocultada, recusada, excluída) some do carrinho.
 */
async function montar(linhas: LinhaCarrinho[]): Promise<ItemCarrinho[]> {
  if (linhas.length === 0) return []
  const produtos = await produtosRepository.buscarPublicadosPorIds(linhas.map((l) => l.produtoId))
  const itens: ItemCarrinho[] = []
  for (const linha of linhas) {
    const produto = produtos.find((p) => p.id === linha.produtoId)
    if (produto) itens.push({ produto, quantidade: limitar(linha.quantidade, produto.estoque) })
  }
  return itens
}

export const carrinhoService = {
  // GET /carrinho
  async obter(usuarioId: string): Promise<Carrinho> {
    return { itens: await montar(await carrinhoRepository.listar(usuarioId)) }
  },

  /**
   * PUT /carrinho: grava o carrinho inteiro que a tela mandou e devolve como ficou.
   * A mesma peça em duas linhas vira uma só, com as quantidades somadas.
   */
  async salvar(usuarioId: string, input: SalvarCarrinhoInput): Promise<Carrinho> {
    const quantidades = new Map<string, number>()
    for (const { produtoId, quantidade } of input.itens) {
      quantidades.set(produtoId, (quantidades.get(produtoId) ?? 0) + quantidade)
    }

    const itens = await montar([...quantidades].map(([produtoId, quantidade]) => ({ produtoId, quantidade })))
    await carrinhoRepository.substituir(
      usuarioId,
      itens.map((i) => ({ produtoId: i.produto.id, quantidade: i.quantidade })),
    )
    return { itens }
  },

  // DELETE /carrinho
  async limpar(usuarioId: string): Promise<void> {
    await carrinhoRepository.limpar(usuarioId)
  },
}
