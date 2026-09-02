import { createClient } from '@/src/lib/supabase/server'
import Link from 'next/link'

export default async function SeriesPage() {
  const supabase = await createClient()
  const { data: mangas } = await supabase.from('mangas').select('*').order('title', { ascending: true })

  return (
    <div className="space-y-6">
      <div className="border-b border-[#1c1e26] pb-4 mt-8">
        <h1 className="text-3xl font-black text-white">Catálogo Completo</h1>
        <p className="text-zinc-400 mt-2">Explore todas as nossas séries, ordenadas alfabeticamente.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
        {mangas?.map(manga => (
          <Link key={manga.id} href={`/manga/${manga.id}`} className="group flex flex-col gap-2">
            <div className="relative aspect-[3/4] rounded-xl overflow-hidden border border-[#1c1e26] group-hover:border-blue-500/50 transition-all">
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-80 z-0" />
              <img src={manga.cover_url} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={manga.title} />
              <div className="absolute bottom-2 left-2 right-2 z-10">
                <h3 className="text-xs sm:text-sm font-bold text-white line-clamp-2 drop-shadow-md group-hover:text-blue-400 transition-colors">{manga.title}</h3>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}