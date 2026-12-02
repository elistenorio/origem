import { prisma } from "../prisma/client"
import type { SalvarCarrinhoInput } from "../../shared/types/carrinho"

type LinhaCarrinho = SalvarCarrinhoInput["itens"][number]

export const carrinhoRepository = {
  /** Linhas do carrinho do usuário, na ordem em que as peças foram adicionadas. */
  async listar(usuarioId: string): Promise<LinhaCarrinho[]> {
    return prisma.itemCarrinho.findMany({
      where: { usuarioId },
      select: { produtoId: true, quantidade: true },
      orderBy: [{ adicionadoEm: "asc" }, { produtoId: "asc" }],
    })
  },

  /**
   * Troca o carrinho inteiro do usuário pelas linhas recebidas, numa transação.
   * Peças que já estavam mantêm a data em que foram adicionadas (a ordem do carrinho não pula).
   */
  async substituir(usuarioId: string, linhas: LinhaCarrinho[]): Promise<void> {
    const ids = linhas.map((l) => l.produtoId)
    // Tudo na transação teria o mesmo horário: cada peça nova ganha 1 ms a mais, na ordem recebida.
    const agora = Date.now()
    await prisma.$transaction([
      prisma.itemCarrinho.deleteMany({ where: { usuarioId, produtoId: { notIn: ids } } }),
      ...linhas.map((l, i) =>
        prisma.itemCarrinho.upsert({
          where: { usuarioId_produtoId: { usuarioId, produtoId: l.produtoId } },
          create: { usuarioId, produtoId: l.produtoId, quantidade: l.quantidade, adicionadoEm: new Date(agora + i) },
          update: { quantidade: l.quantidade },
        }),
      ),
    ])
  },

  async limpar(usuarioId: string): Promise<void> {
    await prisma.itemCarrinho.deleteMany({ where: { usuarioId } })
  },
}
