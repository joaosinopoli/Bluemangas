import { createClient } from '@/src/lib/supabase/server'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronLeft, BookOpen } from 'lucide-react'
import LibraryActions from '@/src/components/LibraryActions'

interface MangaPageProps {
  params: Promise<{ id: string }>
}

export default async function MangaDetails({ params }: MangaPageProps) {
  const { id } = await params
  const supabase = await createClient()

  // 1. Busca os detalhes do Mangá
  const { data: manga } = await supabase
    .from('mangas')
    .select('*')
    .eq('id', id)
    .single()

  if (!manga) notFound()

  // 2. Busca os capítulos vinculados
  const { data: chapters } = await supabase
    .from('chapters')
    .select('*')
    .eq('manga_id', id)
    .order('chapter_number', { ascending: true })

  return (
    <div className="mx-auto max-w-5xl py-4 space-y-6">
      {/* Botão de Voltar Profissional */}
      <Link 
        href="/" 
        className="inline-flex items-center gap-2 text-zinc-400 hover:text-white transition-colors font-medium group"
      >
        <ChevronLeft size={20} className="transition-transform group-hover:-translate-x-1" /> 
        Voltar para o Catálogo
      </Link>

      <div className="flex flex-col gap-8 md:flex-row">
        {/* Coluna da Capa com Shadow Premium */}
        <div className="w-full shrink-0 md:w-80">
          <div className="sticky top-24">
            <img
              src={manga.cover_url}
              alt={manga.title}
              className="aspect-[3/4] w-full rounded-2xl object-cover shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-[#21262d]"
            />
          </div>
        </div>

        {/* Coluna de Informações e Ações */}
        <div className="flex-1 space-y-6">
          <header>
            <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight leading-tight">
              {manga.title}
            </h1>
            <div className="mt-2 flex items-center gap-2 text-brand-primary font-semibold text-sm">
              <BookOpen size={16} />
              <span>{chapters?.length || 0} Capítulos disponíveis</span>
            </div>
          </header>

          {/* Componente de Interação com a Biblioteca (Salvar, Lendo, Finalizado) */}
          <LibraryActions mangaId={manga.id} />

          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Sinopse</h2>
            <p className="whitespace-pre-wrap text-zinc-300 leading-relaxed text-base">
              {manga.synopsis}
            </p>
          </section>

          {/* Lista de Capítulos com Design Escuro Corrigido */}
          <div className="rounded-2xl bg-[#0e1117] border border-[#21262d] p-6 shadow-xl">
            <h2 className="mb-6 text-xl font-bold text-white border-b border-[#21262d] pb-4">
              Lista de Capítulos
            </h2>
            
            {chapters && chapters.length > 0 ? (
              <div className="grid grid-cols-1 gap-2 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                {chapters.map((chapter) => (
                  <Link
                    key={chapter.id}
                    href={`/manga/${id}/read`}
                    className="flex items-center justify-between rounded-xl bg-[#161b22] px-5 py-4 transition-all border border-[#21262d] hover:border-brand-primary hover:bg-[#1c2128] group"
                  >
                    <div className="flex flex-col">
                      <span className="font-bold text-white group-hover:text-brand-primary transition-colors">
                        Capítulo {chapter.chapter_number}
                      </span>
                      {chapter.title && (
                        <span className="text-xs text-zinc-500 mt-1">{chapter.title}</span>
                      )}
                    </div>
                    <div className="rounded-full bg-[#21262d] p-2 text-zinc-400 group-hover:bg-brand-primary group-hover:text-white transition-all">
                      <ChevronLeft size={16} className="rotate-180" />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-zinc-500 py-10 text-center bg-[#0a0c10] rounded-xl border border-dashed border-[#21262d]">
                <p className="text-sm">Nenhum capítulo foi publicado para esta obra ainda.</p>
                {/* Botão de fallback para teste de leitura se não houver capítulos no banco */}
                <Link
                  href={`/manga/${id}/read`}
                  className="mt-4 inline-block text-xs font-bold text-brand-primary hover:underline"
                >
                  Acessar leitor de teste
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}