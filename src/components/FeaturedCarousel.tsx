'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Play, ChevronLeft, ChevronRight, Swords } from 'lucide-react'

export default function FeaturedCarousel({ banners }: { banners: any[] }) {
  const [currentIndex, setCurrentIndex] = useState(0)

  // Roda automaticamente a cada 6 segundos
  useEffect(() => {
    if (!banners || banners.length <= 1) return
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % banners.length)
    }, 6000)
    return () => clearInterval(interval)
  }, [banners])

  const nextSlide = () => setCurrentIndex((prev) => (prev + 1) % banners.length)
  const prevSlide = () => setCurrentIndex((prev) => (prev - 1 + banners.length) % banners.length)

  if (!banners || banners.length === 0) {
    return <div className="h-[380px] bg-[#111319] rounded-2xl flex items-center justify-center text-zinc-500 border border-[#1c1e26]">Nenhuma obra em destaque</div>
  }

  const currentBanner = banners[currentIndex]

  return (
    // Retirei o "flex" daqui e deixei apenas "relative"
    <section className="relative w-full h-[380px] md:h-[400px] rounded-2xl overflow-hidden bg-[#111216] border border-[#1c1e26] group">
      
      {/* Setas de Navegação (Ficam no topo de tudo, z-40) */}
      {banners.length > 1 && (
        <>
          <button onClick={prevSlide} className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 z-40 w-10 h-10 flex items-center justify-center bg-black hover:bg-zinc-900 text-white rounded-full transition shadow-lg opacity-0 group-hover:opacity-100">
            <ChevronLeft size={20} />
          </button>
          <button onClick={nextSlide} className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 z-40 w-10 h-10 flex items-center justify-center bg-black hover:bg-zinc-900 text-white rounded-full transition shadow-lg opacity-0 group-hover:opacity-100">
            <ChevronRight size={20} />
          </button>
        </>
      )}

      {/* CONTEÚDO DA ESQUERDA (TEXTOS E BOTÕES)
        Travado com "absolute left-0" e "w-[50%]" para nunca passar do meio da tela no PC 
      */}
      <div 
        className="absolute inset-y-0 left-0 w-full md:w-[50%] z-20 flex flex-col justify-center px-8 md:pl-16 md:pr-4 animate-in fade-in slide-in-from-left-4 duration-500" 
        key={`content-${currentBanner.id}`}
      >
        <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-3 line-clamp-2 leading-tight">
          {currentBanner.title}
        </h1>
        
        <p className="text-sm text-zinc-400 line-clamp-3 mb-5 leading-relaxed pr-2">
          {currentBanner.synopsis}
        </p>
        
        {/* Grid de Tags Estilo Pílula */}
        <div className="flex flex-wrap gap-2 mb-6">
          <span className="flex items-center gap-2 bg-[#1f2127] text-zinc-300 px-3 py-1.5 rounded-full text-[11px] font-semibold shrink-0">
            <div className="w-2 h-2 rounded-full bg-emerald-500"></div> Em Andamento
          </span>
          <span className="flex items-center gap-2 bg-[#1f2127] text-zinc-300 px-3 py-1.5 rounded-full text-[11px] font-semibold shrink-0">
            <div className="w-2 h-2 rounded-full bg-red-500"></div> Mangá
          </span>
          
          {currentBanner.genres?.slice(0, 3).map((g: string) => (
            <span key={g} className="flex items-center gap-1.5 bg-[#1f2127] text-zinc-300 px-3 py-1.5 rounded-full text-[11px] font-semibold shrink-0">
              <Swords size={12} className="text-zinc-500" /> {g}
            </span>
          ))}
        </div>
        
        {/* Botão de Leitura */}
        <Link 
          href={`/manga/${currentBanner.id}/read`} 
          className="w-fit flex items-center gap-2 bg-[#1f2127] hover:bg-[#2a2d36] text-white px-6 py-2.5 rounded-full text-sm font-bold transition shadow-md"
        >
          <Play size={16} fill="currentColor" /> Comece a ler
        </Link>
      </div>

      {/* IMAGEM DA DIREITA
        Travada na direita com largura de 55% para criar o efeito diagonal sobrepondo o meio 
      */}
      <div 
        className="hidden md:block absolute inset-y-0 right-0 w-[55%] z-10 animate-in fade-in duration-700" 
        key={`img-${currentBanner.id}`}
        style={{
          clipPath: 'polygon(15% 0, 100% 0, 100% 100%, 0% 100%)'
        }}
      >
        <img 
          src={currentBanner.cover_url} 
          alt={currentBanner.title} 
          className="w-full h-full object-cover object-top"
        />
        {/* Degrade na borda para suavizar o corte */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#111216]/90 via-transparent to-transparent w-1/4"></div>
      </div>

      {/* Indicadores (Bolinhas na parte inferior) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex gap-2">
        {banners.map((_, idx) => (
          <button 
            key={idx} 
            onClick={() => setCurrentIndex(idx)}
            className={`w-1.5 h-1.5 rounded-full transition-all ${idx === currentIndex ? 'bg-white w-4' : 'bg-zinc-600 hover:bg-zinc-400'}`}
          />
        ))}
      </div>
    </section>
  )
}