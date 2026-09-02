import type { Metadata } from 'next'
import { Montserrat } from 'next/font/google'
import './globals.css'
import Navbar from '@/src/components/Navbar'
import Footer from '@/src/components/Footer'

const montserrat = Montserrat({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800', '900'] })

export const metadata: Metadata = { 
  title: 'Asmotoon Premium', 
  description: 'Plataforma de Leitura de Mangás' 
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${montserrat.className} bg-[#090a0f] text-zinc-100 min-h-screen flex flex-col antialiased`}>
        {/* Nova Navbar Fixa no Topo */}
        <Navbar />
        
        {/* Conteúdo Principal Centralizado e Limitado em Largura */}
        <main className="flex-1 w-full max-w-[1400px] mx-auto p-4 md:p-6 pt-24">
          {children}
        </main>

        {/* Novo Rodapé */}
        <Footer />
      </body>
    </html>
  )
}