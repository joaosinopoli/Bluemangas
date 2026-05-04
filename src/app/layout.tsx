import type { Metadata } from 'next'
import { Montserrat } from 'next/font/google'
import './globals.css'
import Sidebar from '@/src/components/Sidebar'

const montserrat = Montserrat({ 
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800']
})

export const metadata: Metadata = {
  title: 'Asmotoon Clone',
  description: 'Catálogo de leitura de mangás',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR">
      <body className={`${montserrat.className} bg-[#05070a] text-zinc-100 antialiased flex min-h-screen`}>
        {/* Renderiza a barra lateral fixa */}
        <Sidebar />
        
        {/* O conteúdo principal empurra a margem à esquerda para caber a sidebar no PC */}
        <main className="flex-1 w-full md:ml-64 p-4 md:p-8">
          {children}
        </main>
      </body>
    </html>
  )
}