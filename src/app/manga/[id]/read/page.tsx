'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/src/lib/supabase/client'
import { ZoomIn, ZoomOut, Download, ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { useParams } from 'next/navigation'

export default function MangaReader() {
  const { id } = useParams()
  const [pages, setPages] = useState<string[]>([])
  const [zoom, setZoom] = useState(100)
  const [mangaTitle, setMangaTitle] = useState('')
  const supabase = createClient()

  useEffect(() => {
    const loadChapter = async () => {
      const { data: manga } = await supabase.from('mangas').select('title').eq('id', id).single()
      setMangaTitle(manga?.title || '')

      const { data: chapter } = await supabase.from('chapters')
        .select('pages_urls')
        .eq('manga_id', id)
        .order('chapter_number', { ascending: true })
        .limit(1).single()

      if (chapter) setPages(chapter.pages_urls)
    }
    loadChapter()
  }, [id])

  const downloadAll = async () => {
    alert("Iniciando download das imagens...")
    pages.forEach((url, i) => {
      const link = document.createElement('a')
      link.href = url
      link.download = `page-${i+1}.jpg`
      link.target = "_blank"
      link.click()
    })
  }

  return (
    <div className="min-h-screen bg-[#05070a] text-white">
      {/* Header Fixo */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between bg-[#0b0e14]/90 p-4 backdrop-blur-md border-b border-zinc-800">
        <Link href={`/manga/${id}`} className="flex items-center gap-2 text-zinc-400 hover:text-white">
          <ChevronLeft size={20} /> <span className="hidden sm:inline">Voltar</span>
        </Link>
        <h1 className="text-sm font-bold truncate max-w-[150px] sm:max-w-none">{mangaTitle}</h1>
        <div className="flex gap-4">
          <button onClick={() => setZoom(z => Math.min(z + 20, 200))}><ZoomIn size={20} /></button>
          <button onClick={() => setZoom(z => Math.max(z - 20, 40))}><ZoomOut size={20} /></button>
          <button onClick={downloadAll}><Download size={20} /></button>
        </div>
      </nav>

      {/* Container de Leitura */}
      <div className="flex flex-col items-center pt-20 pb-10 transition-all duration-300" style={{ width: `${zoom}%`, margin: '0 auto' }}>
        {pages.length > 0 ? (
          pages.map((url, i) => (
            <img key={i} src={url} alt={`Pág ${i+1}`} className="w-full max-w-4xl shadow-2xl" loading="lazy" />
          ))
        ) : (
          <p className="mt-20 text-zinc-500">Carregando páginas...</p>
        )}
      </div>
    </div>
  )
}