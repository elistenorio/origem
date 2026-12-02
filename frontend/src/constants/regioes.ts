import type { OpcaoFiltro } from "./categorias"

// Regiões de Pernambuco usadas nos filtros de peças e artesãos.
export const REGIOES: OpcaoFiltro[] = [
  { value: "metropolitana", label: "Região Metropolitana" },
  { value: "zona-da-mata", label: "Zona da Mata" },
  { value: "agreste", label: "Agreste" },
  { value: "sertao", label: "Sertão" },
]


export const ESTADOS: OpcaoFiltro[] = [
  "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA",
  "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO",
].map((uf) => ({ value: uf, label: uf }))
