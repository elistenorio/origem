"use client"

import { useCarrinhoSync } from "@/hooks/useCarrinhoSync"

// Liga a sincronização do carrinho com o backend (useCarrinhoSync). Não desenha nada.
// Fica no layout raiz, ao lado do SessionLoader, então vale para todas as páginas.
export function CartSync() {
  useCarrinhoSync()
  return null
}
