import { Router } from "express"
import { adminRouter } from "./admin.routes"
import { artesaosRouter } from "./artesaos.routes"
import { authRouter } from "./auth.routes"
import { avaliacoesRouter } from "./avaliacoes.routes"
import { carrinhoRouter } from "./carrinho.routes"
import { minhaContaRouter } from "./minhaConta.routes"
import { pedidosRouter } from "./pedidos.routes"
import { filtrosRouter } from "./filtros.routes"
import { freteRouter } from "./frete.routes"
import { newsletterRouter } from "./newsletter.routes"
import { produtosRouter } from "./produtos.routes"
import { usuariosRouter } from "./usuarios.routes"

// Todas as rotas da API (montadas em /api no server.ts), com os mesmos caminhos de docs/api.md.
export const router = Router()

// Autenticação e cadastro
router.use("/auth", authRouter)
router.use("/usuarios", usuariosRouter)

// Vitrine (públicas)
router.use("/produtos", produtosRouter)
router.use("/filtros", filtrosRouter)
router.use("/artesaos", artesaosRouter)
router.use("/frete", freteRouter)
router.use("/newsletter", newsletterRouter)

// Carrinho, pedidos, avaliações e área do usuário logado
router.use("/carrinho", carrinhoRouter)
router.use("/pedidos", pedidosRouter)
router.use("/avaliacoes", avaliacoesRouter)
router.use("/minha-conta", minhaContaRouter)

// Administrador
router.use("/admin", adminRouter)
