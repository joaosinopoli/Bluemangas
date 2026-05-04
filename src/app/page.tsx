import { createClient } from '@/src/lib/supabase/server'
import MangaCard from '@/src/components/MangaCard'
import SearchBar from '@/src/components/SearchBar'

// No Next 15, searchParams é uma Promise
export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  const supabase = await createClient()

  // Constrói a query base
  let query = supabase
    .from('mangas')
    .select('*')
    .order('created_at', { ascending: false })

  // Se houver pesquisa na URL, aplica o filtro (ilike = case insensitive)
  if (q) {
    query = query.or(`title.ilike.%${q}%,synopsis.ilike.%${q}%`)
  }

  const { data: mangas, error } = await query

  return (
    <div className="space-y-8">
      {/* Cabeçalho Consertado (Cores e Layout) */}
      <header className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between border-b border-[#21262d] pb-6">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">Catálogo de Mangás</h1>
          <p className="text-zinc-400 mt-2">Explore os títulos disponíveis para leitura.</p>
        </div>
        
        {/* Barra de Pesquisa */}
        <div className="w-full md:w-auto">
          <SearchBar />
        </div>
      </header>

      {/* Resultados da Pesquisa ou Lista Padrão */}
      {q && (
        <p className="text-sm text-zinc-400">
          Mostrando resultados para: <span className="font-bold text-white">"{q}"</span>
        </p>
      )}

      {error ? (
        <div className="py-10 text-center text-red-400 bg-red-950/20 rounded-xl border border-red-900/30">Erro ao carregar mangás.</div>
      ) : mangas && mangas.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {mangas.map((manga) => (
            <MangaCard
              key={manga.id}
              id={manga.id}
              title={manga.title}
              cover_url={manga.cover_url}
              synopsis={manga.synopsis}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-[#0e1117] rounded-2xl border border-[#21262d]">
          <p className="text-zinc-400">Nenhum mangá encontrado com esses termos.</p>
        </div>
      )}
    </div>
  )
}