'use client'
import { usePathname } from 'next/navigation'

export default function Footer() {
  const pathname = usePathname()
  if (pathname.includes('/read')) return null

  return (
    <footer className="mt-20 border-t border-[#1c1e26] bg-[#090a0f] py-12 text-center">
      <div className="w-12 h-12 mx-auto rounded-full bg-blue-600 flex items-center justify-center mb-4 shadow-[0_0_15px_rgba(37,99,235,0.5)]">
        <span className="text-white font-black text-lg">BM</span>
      </div>
      <h2 className="text-2xl font-black text-white mb-2">Bluemangas</h2>
      <p className="text-zinc-500 max-w-xl mx-auto text-sm leading-relaxed mb-6">
        Bem-vindo ao mundo do Bluemangas. Onde a qualidade encontra a velocidade. 
        Mergulhe em uma coleção fascinante de mangás e novels, tudo ao seu alcance.
      </p>
      <div className="flex justify-center gap-4 text-zinc-500 text-sm font-medium">
        <span className="hover:text-white cursor-pointer transition-colors">Discord</span>
        <span className="hover:text-white cursor-pointer transition-colors">Apoie-nos</span>
        <span className="hover:text-white cursor-pointer transition-colors">Termos</span>
      </div>
    </footer>
  )
}