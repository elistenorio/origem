import type { NextFunction, Request, Response } from "express"
import { carrinhoService } from "../../infrastructure/services/carrinho.service"
import { AppError, naoAutenticado } from "../../shared/AppError"
import { CARRINHO_MAXIMO_ITENS, type SalvarCarrinhoInput } from "../../shared/types/carrinho"
import { ehObjeto, ESTOQUE_MAXIMO, texto } from "../../shared/validacao"

function lerItens(body: unknown): SalvarCarrinhoInput["itens"] {
  const b = ehObjeto(body) ? body : {}
  if (!Array.isArray(b.itens)) throw new AppError(400, "VALIDATION", "Envie os itens do carrinho.")
  if (b.itens.length > CARRINHO_MAXIMO_ITENS) {
    throw new AppError(400, "VALIDATION", `O carrinho aceita até ${CARRINHO_MAXIMO_ITENS} peças diferentes.`)
  }

  return b.itens.map((item) => {
    const i = ehObjeto(item) ? item : {}
    const produtoId = texto(i.produtoId)
    if (!produtoId) throw new AppError(400, "VALIDATION", "Informe a peça de cada item do carrinho.")
    const quantidade = i.quantidade
    if (typeof quantidade !== "number" || !Number.isInteger(quantidade) || quantidade < 1 || quantidade > ESTOQUE_MAXIMO) {
      throw new AppError(400, "VALIDATION", `A quantidade de cada peça precisa ser um número inteiro de 1 a ${ESTOQUE_MAXIMO}.`)
    }
    return { produtoId, quantidade }
  })
}

export const carrinhoController = {
  // GET /carrinho
  async obter(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw naoAutenticado()
      return res.status(200).json(await carrinhoService.obter(req.user.id))
    } catch (err) {
      return next(err)
    }
  },

  // PUT /carrinho — corpo: { itens: [{ produtoId, quantidade }] }
  async salvar(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw naoAutenticado()
      const itens = lerItens(req.body)
      return res.status(200).json(await carrinhoService.salvar(req.user.id, { itens }))
    } catch (err) {
      return next(err)
    }
  },

  // DELETE /carrinho
  async limpar(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw naoAutenticado()
      await carrinhoService.limpar(req.user.id)
      return res.status(204).send()
    } catch (err) {
      return next(err)
    }
  },
}
