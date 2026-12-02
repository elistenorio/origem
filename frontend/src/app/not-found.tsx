import NextLink from "next/link"
import { Button } from "@chakra-ui/react"
import { TopNav } from "@/components/layout/TopNav"
import { Header } from "@/components/layout/Header"
import { Footer } from "@/components/layout/Footer"
import { PageContainer } from "@/components/layout/PageContainer"
import { EmptyMessage } from "@/components/feedback/EmptyMessage"

export default function NotFound() {
  return (
    <>
      <TopNav />
      <Header />
      <main>
        <PageContainer>
          <EmptyMessage titulo="Página não encontrada" descricao="O endereço pode ter mudado ou a página não existe mais.">
            <Button asChild variant="origem"><NextLink href="/catalogo">Ver catálogo</NextLink></Button>
          </EmptyMessage>
        </PageContainer>
      </main>
      <Footer />
    </>
  )
}
