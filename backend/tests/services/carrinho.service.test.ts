import { carrinhoRepository } from "../../src/infrastructure/repositories/carrinho.repository"
import { produtosRepository } from "../../src/infrastructure/repositories/produtos.repository"
import { carrinhoService } from "../../src/infrastructure/services/carrinho.service"
import { produtoFake } from "../helpers/fixtures"

jest.mock("../../src/infrastructure/repositories/carrinho.repository", () => ({
  carrinhoRepository: { listar: jest.fn(), substituir: jest.fn(), limpar: jest.fn() },
}))
jest.mock("../../src/infrastructure/repositories/produtos.repository", () => ({
  produtosRepository: { buscarPublicadosPorIds: jest.fn() },
}))

const listar = jest.mocked(carrinhoRepository.listar)
const substituir = jest.mocked(carrinhoRepository.substituir)
const limpar = jest.mocked(carrinhoRepository.limpar)
const buscarPublicadosPorIds = jest.mocked(produtosRepository.buscarPublicadosPorIds)

describe("carrinhoService.obter", () => {
  it("carrinho vazio não consulta as peças", async () => {
    listar.mockResolvedValue([])

    await expect(carrinhoService.obter("u1")).resolves.toEqual({ itens: [] })
    expect(buscarPublicadosPorIds).not.toHaveBeenCalled()
  })

  it("devolve cada linha com a peça atual, na ordem do carrinho", async () => {
    listar.mockResolvedValue([
      { produtoId: "p5", quantidade: 1 },
      { produtoId: "p3", quantidade: 2 },
    ])
    buscarPublicadosPorIds.mockResolvedValue([produtoFake({ id: "p3" }), produtoFake({ id: "p5", titulo: "Vaso" })])

    const { itens } = await carrinhoService.obter("u1")

    expect(itens.map((i) => [i.produto.id, i.quantidade])).toEqual([
      ["p5", 1],
      ["p3", 2],
    ])
  })

  it("peça que saiu da vitrine some do carrinho", async () => {
    listar.mockResolvedValue([
      { produtoId: "p3", quantidade: 1 },
      { produtoId: "p8", quantidade: 1 },
    ])
    buscarPublicadosPorIds.mockResolvedValue([produtoFake({ id: "p3" })])

    const { itens } = await carrinhoService.obter("u1")

    expect(itens.map((i) => i.produto.id)).toEqual(["p3"])
  })

  it("quantidade acima do estoque atual é reduzida ao estoque", async () => {
    listar.mockResolvedValue([{ produtoId: "p3", quantidade: 5 }])
    buscarPublicadosPorIds.mockResolvedValue([produtoFake({ estoque: 2 })])

    const { itens } = await carrinhoService.obter("u1")

    expect(itens[0].quantidade).toBe(2)
  })

  it("peça esgotada fica com 1 unidade (o checkout é que recusa)", async () => {
    listar.mockResolvedValue([{ produtoId: "p3", quantidade: 3 }])
    buscarPublicadosPorIds.mockResolvedValue([produtoFake({ estoque: 0 })])

    const { itens } = await carrinhoService.obter("u1")

    expect(itens[0].quantidade).toBe(1)
  })
})

describe("carrinhoService.salvar", () => {
  it("grava e devolve o carrinho com as peças da vitrine", async () => {
    buscarPublicadosPorIds.mockResolvedValue([produtoFake({ id: "p3", estoque: 6 })])

    const carrinho = await carrinhoService.salvar("u1", { itens: [{ produtoId: "p3", quantidade: 2 }] })

    expect(substituir).toHaveBeenCalledWith("u1", [{ produtoId: "p3", quantidade: 2 }])
    expect(carrinho.itens).toHaveLength(1)
    expect(carrinho.itens[0]).toMatchObject({ produto: { id: "p3" }, quantidade: 2 })
  })

  it("a mesma peça em duas linhas vira uma só, com as quantidades somadas", async () => {
    buscarPublicadosPorIds.mockResolvedValue([produtoFake({ id: "p3", estoque: 6 })])

    await carrinhoService.salvar("u1", {
      itens: [
        { produtoId: "p3", quantidade: 1 },
        { produtoId: "p3", quantidade: 2 },
      ],
    })

    expect(substituir).toHaveBeenCalledWith("u1", [{ produtoId: "p3", quantidade: 3 }])
  })

  it("não grava peças fora da vitrine nem quantidade acima do estoque", async () => {
    buscarPublicadosPorIds.mockResolvedValue([produtoFake({ id: "p3", estoque: 2 })])

    await carrinhoService.salvar("u1", {
      itens: [
        { produtoId: "p3", quantidade: 9 },
        { produtoId: "p8", quantidade: 1 },
      ],
    })

    expect(substituir).toHaveBeenCalledWith("u1", [{ produtoId: "p3", quantidade: 2 }])
  })

  it("lista vazia esvazia o carrinho", async () => {
    await expect(carrinhoService.salvar("u1", { itens: [] })).resolves.toEqual({ itens: [] })
    expect(substituir).toHaveBeenCalledWith("u1", [])
  })
})

describe("carrinhoService.limpar", () => {
  it("apaga o carrinho do usuário", async () => {
    await carrinhoService.limpar("u1")

    expect(limpar).toHaveBeenCalledWith("u1")
  })
})
