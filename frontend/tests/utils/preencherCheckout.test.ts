import type { MinhaConta } from "@/types/usuario"
import { preencherComConta } from "@/utils/preencherCheckout"
import { dadosCheckoutFake } from "../helpers/fixtures"

const vazio = dadosCheckoutFake({
  nome: "", email: "", telefone: "", cpf: "",
  cep: "", rua: "", numero: "", complemento: "", bairro: "", cidade: "", estado: "",
})

const conta: MinhaConta = {
  id: "u1",
  nome: "Ana Beatriz Souza",
  email: "ana.beatriz@email.com",
  perfil: "comprador",
  status: "ativo",
  cidade: "Recife/PE",
  criadoEm: "2026-06-12T10:00:00Z",
  cpf: "***.456.789-**",
  telefone: "(81) 99876-5432",
  endereco: { cep: "50030-170", rua: "Rua do Bom Jesus", numero: "123", complemento: "", bairro: "Recife Antigo", cidade: "Recife", estado: "PE" },
  formasPagamento: [],
  preferencias: { newsletter: false, novidadesArtesaos: false, whatsapp: false },
}

describe("preencherComConta (checkout de quem está logado)", () => {
  it("preenche nome, e-mail, telefone e endereço com os dados da conta", () => {
    const dados = preencherComConta(vazio, conta)

    expect(dados).toMatchObject({
      nome: "Ana Beatriz Souza",
      email: "ana.beatriz@email.com",
      telefone: "(81) 99876-5432",
      cep: "50030-170",
      rua: "Rua do Bom Jesus",
      numero: "123",
      bairro: "Recife Antigo",
      cidade: "Recife",
      estado: "PE",
    })
  })

  it("não usa o CPF mascarado que a API devolve", () => {
    expect(preencherComConta(vazio, conta).cpf).toBe("")
  })

  it("não troca o que a pessoa já digitou", () => {
    const dados = preencherComConta({ ...vazio, nome: "Ana B.", cep: "55000-000" }, conta)

    expect(dados.nome).toBe("Ana B.")
    expect(dados.cep).toBe("55000-000")
    expect(dados.email).toBe("ana.beatriz@email.com")
  })

  it("conta sem endereço salvo deixa os campos de endereço vazios", () => {
    const semEndereco = { ...conta, endereco: undefined } as unknown as MinhaConta

    expect(preencherComConta(vazio, semEndereco).rua).toBe("")
  })
})
