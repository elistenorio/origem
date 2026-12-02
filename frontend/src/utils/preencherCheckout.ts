import type { DadosCheckout } from "@/types/checkout"
import type { MinhaConta } from "@/types/usuario"

// Campos do checkout que vêm da conta (GET /minha-conta). O CPF fica de fora: a API devolve ele mascarado.
type CampoDaConta = "nome" | "email" | "telefone" | "cep" | "rua" | "numero" | "complemento" | "bairro" | "cidade" | "estado"

/**
 * Preenche o checkout com os dados da conta de quem está logado.
 * Só preenche campo vazio: o que a pessoa já digitou nunca é trocado.
 */
export function preencherComConta(dados: DadosCheckout, conta: MinhaConta): DadosCheckout {
  const daConta: Record<CampoDaConta, string | undefined> = {
    nome: conta.nome,
    email: conta.email,
    telefone: conta.telefone,
    ...conta.endereco,
  }
  const preenchido = { ...dados }
  for (const [campo, valor] of Object.entries(daConta) as [CampoDaConta, string | undefined][]) {
    if (!preenchido[campo] && valor) preenchido[campo] = valor
  }
  return preenchido
}
