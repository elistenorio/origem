import type { OpcaoFrete } from "@/types/frete"
import { useCartStore } from "@/store/cartStore"
import { juntarCarrinhos, paraLinhas } from "@/utils/carrinho"
import { conjBrasileiro, toalhaDeRenda, vasoDeBarroBiscoito } from "../helpers/fixtures"

describe("paraLinhas", () => {
  it("manda só a peça e a quantidade para o PUT /carrinho", () => {
    expect(paraLinhas([{ produto: conjBrasileiro, quantidade: 2 }])).toEqual([{ produtoId: conjBrasileiro.id, quantidade: 2 }])
  })
})

describe("juntarCarrinhos (no login)", () => {
  it("peças salvas vêm primeiro, depois as adicionadas como visitante", () => {
    const linhas = juntarCarrinhos([{ produto: toalhaDeRenda, quantidade: 1 }], [{ produto: conjBrasileiro, quantidade: 1 }])

    expect(linhas.map((l) => l.produtoId)).toEqual([toalhaDeRenda.id, conjBrasileiro.id])
  })

  it("peça nos dois carrinhos soma as quantidades (2 salvas + 1 de visitante = 3)", () => {
    const linhas = juntarCarrinhos([{ produto: conjBrasileiro, quantidade: 2 }], [{ produto: conjBrasileiro, quantidade: 1 }])

    expect(linhas).toEqual([{ produtoId: conjBrasileiro.id, quantidade: 3 }])
  })

  it("sem nada de visitante, fica o carrinho salvo", () => {
    const salvo = [
      { produto: toalhaDeRenda, quantidade: 1 },
      { produto: vasoDeBarroBiscoito, quantidade: 2 },
    ]

    expect(juntarCarrinhos(salvo, [])).toEqual(paraLinhas(salvo))
  })
})

describe("cartStore.setItems", () => {
  beforeEach(() => {
    localStorage.clear()
    useCartStore.setState({ items: [], frete: null })
  })

  it("troca os itens pelos do backend e mantém o frete escolhido", () => {
    const frete: OpcaoFrete = { modalidade: "pac", nome: "PAC", valor: 20, prazo: "5 dias úteis" }
    useCartStore.setState({ items: [{ produto: conjBrasileiro, quantidade: 1 }], frete })

    useCartStore.getState().setItems([{ produto: toalhaDeRenda, quantidade: 2 }])

    expect(useCartStore.getState().items).toEqual([{ produto: toalhaDeRenda, quantidade: 2 }])
    expect(useCartStore.getState().frete).toEqual(frete)
  })
})
