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

describe("cartStore: carrinho sincronizado e dono", () => {
  const carrinho = () => useCartStore.getState()

  beforeEach(() => {
    localStorage.clear()
    useCartStore.setState({ items: [], frete: null, dono: null })
  })

  it("setItems troca os itens pelos do backend, marca o dono e mantém o frete escolhido", () => {
    const frete: OpcaoFrete = { modalidade: "pac", nome: "PAC", valor: 20, prazo: "5 dias úteis" }
    useCartStore.setState({ items: [{ produto: conjBrasileiro, quantidade: 1 }], frete })

    carrinho().setItems([{ produto: toalhaDeRenda, quantidade: 2 }], "u1")

    expect(carrinho().items).toEqual([{ produto: toalhaDeRenda, quantidade: 2 }])
    expect(carrinho().dono).toBe("u1")
    expect(carrinho().frete).toEqual(frete)
  })

  it("carrinho montado sem login não tem dono", () => {
    carrinho().addItem(conjBrasileiro, 1)

    expect(carrinho().dono).toBeNull()
  })

  it("clearCart esvazia itens, frete e dono", () => {
    carrinho().setItems([{ produto: conjBrasileiro, quantidade: 1 }], "u1")

    carrinho().clearCart()

    expect(carrinho()).toMatchObject({ items: [], frete: null, dono: null })
  })

  it("sessão expirada: clearIfOwned esvazia o carrinho que era de uma conta", () => {
    carrinho().setItems([{ produto: conjBrasileiro, quantidade: 2 }], "u1")

    carrinho().clearIfOwned()

    expect(carrinho().items).toEqual([])
    expect(carrinho().dono).toBeNull()
  })

  it("clearIfOwned não mexe no carrinho de visitante", () => {
    carrinho().addItem(conjBrasileiro, 1)

    carrinho().clearIfOwned()

    expect(carrinho().items).toHaveLength(1)
  })

  it("setDono marca o carrinho como da conta, sem mexer nos itens", () => {
    carrinho().addItem(conjBrasileiro, 1)

    carrinho().setDono("u1")

    expect(carrinho().dono).toBe("u1")
    expect(carrinho().items).toHaveLength(1)
  })

  it("o dono fica salvo no localStorage junto com os itens", () => {
    carrinho().setItems([{ produto: conjBrasileiro, quantidade: 1 }], "u1")

    expect(JSON.parse(localStorage.getItem("origem-carrinho") ?? "{}").state.dono).toBe("u1")
  })
})
