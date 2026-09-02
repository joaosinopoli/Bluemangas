import { createClient } from '@/src/lib/supabase/server'
import Link from 'next/link'
import { ChevronRight, Share2, AlertTriangle, MessageSquare, Heart } from 'lucide-react'
import FeaturedCarousel from '@/src/components/FeaturedCarousel'

const SectionHeader = ({ title, link }: { title: string, link: string }) => (
  <div className="flex items-center justify-between mb-4 mt-12">
    <h2 className="text-xl font-bold text-white border-l-4 border-blue-600 pl-3 uppercase italic tracking-tighter">{title}</h2>
    <Link href={link} className="text-xs font-semibold text-zinc-400 hover:text-white flex items-center gap-1">
      Ver todos <ChevronRight size={14} />
    </Link>
  </div>
)

const LatestUpdateCard = ({ manga }: { manga: any }) => {
  const latestChapters = manga.chapters?.slice(0, 3) || []
  return (
    <div className="flex gap-3 bg-[#111319] p-2.5 rounded-xl border border-[#1c1e26] hover:border-blue-900/50 transition group">
      <div className="relative w-24 shrink-0 aspect-[3/4] rounded-lg overflow-hidden">
        <div className="absolute top-1 left-1 bg-emerald-600 text-[9px] font-bold px-1.5 py-0.5 rounded text-white z-10">UP</div>
        <img src={manga.cover_url} alt={manga.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
      </div>
      <div className="flex-1 flex flex-col justify-between py-1">
        <Link href={`/manga/${manga.id}`} className="text-sm font-bold text-white line-clamp-2 leading-tight hover:text-blue-400 transition">{manga.title}</Link>
        <div className="space-y-1.5 mt-2">
          {latestChapters.map((cap: any) => (
            <Link key={cap.id} href={`/manga/${manga.id}/read`} className="flex items-center justify-between bg-[#1c1e26] hover:bg-[#252833] rounded px-2 py-1.5 transition">
              <span className="text-[11px] font-medium text-zinc-300">Cap. {cap.chapter_number}</span>
              <span className="text-[10px] text-zinc-500">{new Date(cap.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</span>
            </Link>
          ))}
          {latestChapters.length === 0 && <span className="text-[11px] text-zinc-500 px-2">Sem capítulos</span>}
        </div>
      </div>
    </div>
  )
}

const NetflixRow = ({ title, mangas }: { title: string, mangas: any[] }) => {
  if (!mangas || mangas.length === 0) return null
  return (
    <div className="space-y-4 my-8">
      <SectionHeader title={title} link="/series" />
      <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar snap-x">
        {mangas.map((m) => (
          <Link key={m.id} href={`/manga/${m.id}`} className="w-[140px] md:w-[200px] shrink-0 snap-start group">
            <div className="relative aspect-[3/4] w-full rounded-xl overflow-hidden border border-[#1c1e26] group-hover:border-blue-500 transition-all">
              <img src={m.cover_url} alt={m.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                 <span className="text-xs font-bold text-white line-clamp-2">{m.title}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

export default async function HomePage() {
  const supabase = await createClient()

  // 1. Dados do Usuário (Para Continuar Lendo / Salvos)
  const { data: { user } } = await supabase.auth.getUser()
  let userLibrary: any[] = []
  if (user) {
    const { data } = await supabase.from('user_library').select('manga_id, status').eq('user_id', user.id)
    if (data) userLibrary = data
  }

  // 2. Configurações Dinâmicas da Home
  const { data: featuredData } = await supabase.from('home_featured').select('*, mangas(*)').order('order_index')
  const { data: sectionConfigs } = await supabase.from('home_sections').select('*').order('order_index')

  // 3. Mangás e Capítulos
  const { data: mangas } = await supabase.from('mangas').select('*, chapters(id, chapter_number, created_at)').order('created_at', { ascending: false })
  const safeMangas = mangas || []
  safeMangas.forEach(m => {
    if (m.chapters) m.chapters.sort((a: any, b: any) => b.chapter_number - a.chapter_number)
  })

  const banners = featuredData?.map(f => f.mangas).filter(Boolean) || []
  const trendingMangas = safeMangas.slice(0, 8) // Top 8 fixos por enquanto

  return (
    <div className="w-full">
      <div className="flex flex-col xl:flex-row gap-6 mb-8">
        
        {/* LADO ESQUERDO: DESTAQUE */}
        <div className="flex-[3] flex flex-col gap-4">
          <h2 className="text-xl font-bold text-white mb-1 uppercase tracking-tighter italic border-l-4 border-blue-600 pl-3">Destaque</h2>
          <FeaturedCarousel banners={banners.length > 0 ? banners : safeMangas.slice(0, 3)} />
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-2">
            <Link href="/" className="flex items-center justify-between bg-blue-950/30 border border-blue-900/50 p-4 rounded-xl hover:bg-blue-900/40 transition"><div><h4 className="text-xs font-bold text-white">Compartilhe</h4><p className="text-[10px] text-blue-300">Bluemangas</p></div><button className="bg-blue-600 p-2 rounded-full text-white"><Share2 size={14} /></button></Link>
            <Link href="/reportar-bug" className="flex items-center justify-between bg-[#111319] border border-[#1c1e26] p-4 rounded-xl hover:bg-[#1c1e26] transition"><div><h4 className="text-xs font-bold text-white">Achou um erro?</h4><p className="text-[10px] text-zinc-500">Reporte para nós</p></div><span className="flex items-center gap-1 bg-red-500/10 text-red-500 px-3 py-1.5 rounded-full text-xs font-bold"><AlertTriangle size={12}/> Suporte</span></Link>
            <Link href="/" className="flex items-center justify-between bg-[#111319] border border-[#1c1e26] p-4 rounded-xl hover:bg-[#1c1e26] transition"><div><h4 className="text-xs font-bold text-white">Comunidade</h4><p className="text-[10px] text-zinc-500">Junte-se a nós</p></div><button className="flex items-center gap-1 bg-[#5865F2] text-white px-3 py-1.5 rounded-full text-xs font-bold"><MessageSquare size={12}/> Discord</button></Link>
            <Link href="/" className="flex items-center justify-between bg-[#111319] border border-[#1c1e26] p-4 rounded-xl hover:bg-[#1c1e26] transition"><div><h4 className="text-xs font-bold text-white">Apoie-nos</h4><p className="text-[10px] text-zinc-500">Mantenha o site vivo</p></div><button className="flex items-center gap-1 bg-orange-500 text-white px-3 py-1.5 rounded-full text-xs font-bold"><Heart size={12} fill="currentColor"/> Doar</button></Link>
          </div>
        </div>

        {/* LADO DIREITO: EM ALTA */}
        <div className="xl:w-[350px] shrink-0 flex flex-col gap-4">
          <h2 className="text-xl font-bold text-white mb-1 uppercase tracking-tighter italic border-l-4 border-blue-600 pl-3">Em Alta</h2>
          <div className="bg-[#111319] border border-[#1c1e26] rounded-2xl p-4 flex flex-col gap-4">
            {trendingMangas.map((manga, index) => {
              const rank = index + 1;
              if (rank === 1) {
                return (
                  <Link key={manga.id} href={`/manga/${manga.id}`} className="relative block rounded-xl overflow-hidden group">
                    <img src={manga.cover_url} className="w-full h-40 object-cover group-hover:scale-105 transition-transform" alt="trending" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#090a0f] to-transparent opacity-90" />
                    <div className="absolute bottom-0 p-3 flex gap-3 items-end">
                      <span className="text-5xl font-black text-white drop-shadow-lg italic">#{rank}</span>
                      <div className="pb-1"><h3 className="text-sm font-bold text-white leading-tight line-clamp-2">{manga.title}</h3><p className="text-[10px] text-blue-400 mt-1 line-clamp-1">{manga.genres?.join(', ') || 'Mangá'}</p></div>
                    </div>
                  </Link>
                )
              }
              return (
                <Link key={manga.id} href={`/manga/${manga.id}`} className="flex gap-3 items-center group">
                  <span className="text-2xl font-black text-zinc-600 italic w-6 text-center group-hover:text-blue-500 transition-colors">{rank}</span>
                  <img src={manga.cover_url} className="w-12 h-16 object-cover rounded-md border border-[#1c1e26]" alt="cover" />
                  <div className="flex-1"><h4 className="text-xs font-bold text-zinc-200 line-clamp-1 group-hover:text-blue-400 transition-colors">{manga.title}</h4><p className="text-[10px] text-zinc-500 mt-0.5 line-clamp-1">{manga.genres?.slice(0, 2).join(', ') || 'Mangá'}</p></div>
                </Link>
              )
            })}
          </div>
        </div>
      </div>

      {/* --- SEÇÕES DINÂMICAS DO ADMIN --- */}
      {sectionConfigs?.map(config => {
        let sectionMangas: any[] = []

        // Lógica 1: Filtrar por Gênero
        if (config.section_type === 'genre') {
          sectionMangas = safeMangas.filter(m => m.genres?.includes(config.genre_filter))
          return <NetflixRow key={config.id} title={config.title} mangas={sectionMangas.slice(0, 15)} />
        }

        // Lógica 2: Lançamentos Recentes (Filtro por X dias)
        if (config.section_type === 'latest_added') {
          const limitDate = new Date()
          limitDate.setDate(limitDate.getDate() - (config.days_limit || 30))
          sectionMangas = safeMangas.filter(m => new Date(m.created_at) >= limitDate)
          return <NetflixRow key={config.id} title={config.title} mangas={sectionMangas.slice(0, 15)} />
        }

        // Lógica 3: Continuar Lendo (Específico do Usuário)
        if (config.section_type === 'continue_reading') {
          if (!user) return null // Se não estiver logado, nem mostra a seção
          const readingIds = userLibrary.filter(l => l.status === 'reading').map(l => l.manga_id)
          sectionMangas = safeMangas.filter(m => readingIds.includes(m.id))
          return <NetflixRow key={config.id} title={config.title} mangas={sectionMangas} />
        }

        // Lógica 4: Obras Salvas (Específico do Usuário)
        if (config.section_type === 'saved') {
          if (!user) return null
          const savedIds = userLibrary.filter(l => l.status === 'saved' || l.status === 'plan_to_read').map(l => l.manga_id)
          sectionMangas = safeMangas.filter(m => savedIds.includes(m.id))
          return <NetflixRow key={config.id} title={config.title} mangas={sectionMangas} />
        }

        // Lógica 5: Últimas Atualizações (Renderização Especial com Lista de Capítulos)
        if (config.section_type === 'latest_updates') {
          // Pega mangás que possuem capítulos, ordenados pela data de criação do último capítulo
          const updatedMangas = safeMangas.filter(m => m.chapters && m.chapters.length > 0)
          
          if (updatedMangas.length === 0) return null
          
          return (
            <div key={config.id} className="my-8">
              <SectionHeader title={config.title} link="/lancamentos" />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {updatedMangas.slice(0, 12).map(manga => (
                  <LatestUpdateCard key={manga.id} manga={manga} />
                ))}
              </div>
            </div>
          )
        }

        return null
      })}

    </div>
  )
}