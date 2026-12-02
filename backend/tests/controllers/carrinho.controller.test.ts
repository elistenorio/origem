import { carrinhoController } from "../../src/application/controllers/carrinho.controller"
import { carrinhoService } from "../../src/infrastructure/services/carrinho.service"
import { compradorLogado, produtoFake } from "../helpers/fixtures"
import { esperarAppError, fakeNext, fakeReq, fakeRes } from "../helpers/http"

jest.mock("../../src/infrastructure/services/carrinho.service", () => ({
  carrinhoService: { obter: jest.fn(), salvar: jest.fn(), limpar: jest.fn() },
}))

const obter = jest.mocked(carrinhoService.obter)
const salvar = jest.mocked(carrinhoService.salvar)
const limpar = jest.mocked(carrinhoService.limpar)

async function enviar(body: unknown) {
  const res = fakeRes()
  const next = fakeNext()
  await carrinhoController.salvar(fakeReq({ body, user: compradorLogado }), res, next)
  return { res, next }
}

describe("carrinhoController.obter", () => {
  it("sem login responde 401", async () => {
    const next = fakeNext()
    await carrinhoController.obter(fakeReq(), fakeRes(), next)

    esperarAppError(next, 401, "UNAUTHORIZED")
  })

  it("devolve o carrinho do usuário do cookie", async () => {
    const carrinho = { itens: [{ produto: produtoFake(), quantidade: 1 }] }
    obter.mockResolvedValue(carrinho)
    const res = fakeRes()

    await carrinhoController.obter(fakeReq({ user: compradorLogado }), res, fakeNext())

    expect(obter).toHaveBeenCalledWith("u1")
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(carrinho)
  })
})

describe("carrinhoController.salvar - validação", () => {
  it("sem a lista de itens responde 400", async () => {
    const { next } = await enviar({})

    esperarAppError(next, 400, "VALIDATION", "Envie os itens do carrinho.")
    expect(salvar).not.toHaveBeenCalled()
  })

  it("item sem peça responde 400", async () => {
    const { next } = await enviar({ itens: [{ quantidade: 1 }] })

    esperarAppError(next, 400, "VALIDATION", "Informe a peça de cada item do carrinho.")
  })

  it.each([0, -1, 1.5, "2", 1000])("quantidade %p responde 400", async (quantidade) => {
    const { next } = await enviar({ itens: [{ produtoId: "p3", quantidade }] })

    esperarAppError(next, 400, "VALIDATION", "A quantidade de cada peça precisa ser um número inteiro de 1 a 999.")
  })

  it("mais de 50 peças diferentes responde 400", async () => {
    const itens = Array.from({ length: 51 }, (_, i) => ({ produtoId: `p${i}`, quantidade: 1 }))
    const { next } = await enviar({ itens })

    esperarAppError(next, 400, "VALIDATION", "O carrinho aceita até 50 peças diferentes.")
  })

  it("corpo válido chama o service com os itens limpos e responde 200", async () => {
    salvar.mockResolvedValue({ itens: [] })
    const { res } = await enviar({ itens: [{ produtoId: " p3 ", quantidade: 2, extra: "ignorado" }] })

    expect(salvar).toHaveBeenCalledWith("u1", { itens: [{ produtoId: "p3", quantidade: 2 }] })
    expect(res.status).toHaveBeenCalledWith(200)
  })
})

describe("carrinhoController.limpar", () => {
  it("esvazia o carrinho e responde 204", async () => {
    const res = fakeRes()

    await carrinhoController.limpar(fakeReq({ user: compradorLogado }), res, fakeNext())

    expect(limpar).toHaveBeenCalledWith("u1")
    expect(res.status).toHaveBeenCalledWith(204)
  })
})
