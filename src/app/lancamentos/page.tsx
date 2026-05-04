import { createClient } from '@/src/lib/supabase/server'
import MangaCard from '@/src/components/MangaCard'

export default async function LancamentosPage() {
  const supabase = await createClient()

  // Busca os 10 mais recentes
  const { data: mangas } = await supabase
    .from('mangas')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10)

  return (
    <div className="space-y-8">
      <header className="border-b border-[#21262d] pb-6">
        <h1 className="text-3xl font-black text-white tracking-tight">Últimos Lançamentos</h1>
        <p className="text-zinc-400 mt-2">Os títulos mais frescos que acabaram de chegar no catálogo.</p>
      </header>

      {mangas && mangas.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {mangas.map((manga) => (
            <MangaCard key={manga.id} {...manga} />
          ))}
        </div>
      ) : null}
    </div>
  )
}