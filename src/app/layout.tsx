import type { Metadata } from 'next'
import { Montserrat } from 'next/font/google'
import './globals.css'
import Sidebar from '@/src/components/Sidebar'

const montserrat = Montserrat({ subsets: ['latin'], weight: ['400', '700', '900'] })

export const metadata: Metadata = { title: 'Bluemangas', description: 'Plataforma Premium de Mangás' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${montserrat.className} bg-[#05070a] text-zinc-100 flex min-h-screen`}>
        <Sidebar />
        <main className="flex-1 w-full md:ml-64 p-4 md:p-8 pt-24 md:pt-8 overflow-x-hidden">
          {children}
        </main>
      </body>
    </html>
  )
}