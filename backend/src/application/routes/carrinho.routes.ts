import { Router } from "express"
import { carrinhoController } from "../controllers/carrinho.controller"
import { authMiddleware } from "../../middleware/authMiddleware"

export const carrinhoRouter = Router()

// Carrinho do usuário logado (qualquer perfil): o dono vem do cookie, nunca de um id na URL.
carrinhoRouter.use(authMiddleware)

carrinhoRouter.get("/", carrinhoController.obter)
carrinhoRouter.put("/", carrinhoController.salvar)
carrinhoRouter.delete("/", carrinhoController.limpar)
