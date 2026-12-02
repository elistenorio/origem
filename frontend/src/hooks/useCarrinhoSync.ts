"use client"

import { useEffect, useRef } from "react"
import { carrinhoService } from "@/services/carrinho.service"
import { useAuthStore } from "@/store/authStore"
import { useCartStore } from "@/store/cartStore"
import { juntarCarrinhos, paraLinhas } from "@/utils/carrinho"

const ESPERA_MS = 500 // junta cliques seguidos (ex.: "+" várias vezes) numa requisição só

// Mantém o carrinho do navegador igual ao salvo no backend enquanto o usuário está logado.
// 1a. Login (a pessoa estava deslogada e entrou): soma o que ela montou como visitante ao carrinho salvo.
// 1b. Página aberta ou recarregada já logada: usa o carrinho salvo (o navegador só tem uma cópia dele).
// 2. Depois: cada mudança no store vai para o backend (PUT /carrinho), com uma pequena espera.
// Sem login nada é enviado: o carrinho fica só no localStorage, como antes.
export function useCarrinhoSync() {
  const usuarioId = useAuthStore((s) => s.usuario?.id)
  const verificado = useAuthStore((s) => s.verificado)

  // true depois que a sessão foi conferida e não havia ninguém logado: o próximo usuário é um login de verdade.
  const estavaDeslogado = useRef(false)
  useEffect(() => {
    if (verificado && !usuarioId) estavaDeslogado.current = true
  }, [verificado, usuarioId])

  useEffect(() => {
    if (!usuarioId) return
    const contaId = usuarioId // id já conferido, para as funções abaixo

    const acabouDeEntrar = estavaDeslogado.current
    estavaDeslogado.current = false
    const aindaLogado = () => useAuthStore.getState().usuario?.id === usuarioId
    let sincronizado = false
    let relogio: ReturnType<typeof setTimeout> | undefined

    async function carregar() {
      try {
        const salvo = await carrinhoService.obter()
        // Carrinho com dono é cópia de um carrinho salvo, nunca de visitante: não entra na soma.
        const { items, dono } = useCartStore.getState()
        const visitante = dono ? [] : items
        const carrinho =
          acabouDeEntrar && visitante.length > 0
            ? await carrinhoService.salvar(juntarCarrinhos(salvo.itens, visitante))
            : salvo
        if (!aindaLogado()) return
        useCartStore.getState().setItems(carrinho.itens, contaId)
        sincronizado = true
      } catch (erro) {
        // Backend fora do ar: o carrinho continua funcionando no navegador.
        console.error("Não foi possível carregar o carrinho salvo.", erro)
      }
    }

    const cancelar = useCartStore.subscribe((estado, anterior) => {
      if (!sincronizado || estado.items === anterior.items) return
      // Ex.: o checkout esvazia o carrinho (e o dono) depois do pedido; enquanto logado, ele continua desta conta.
      if (aindaLogado() && estado.dono !== contaId) useCartStore.getState().setDono(contaId)
      clearTimeout(relogio)
      relogio = setTimeout(() => {
        // Logout no meio da espera: o carrinho esvaziado na saída não pode apagar o salvo.
        if (!aindaLogado()) return
        carrinhoService.salvar(paraLinhas(useCartStore.getState().items)).catch((erro) => {
          console.error("Não foi possível salvar o carrinho.", erro)
        })
      }, ESPERA_MS)
    })

    carregar()
    return () => {
      cancelar()
      clearTimeout(relogio)
    }
  }, [usuarioId])
}
