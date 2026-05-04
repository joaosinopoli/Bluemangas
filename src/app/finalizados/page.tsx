import { createClient } from '@/src/lib/supabase/server'
import MangaCard from '@/src/components/MangaCard'
import { Bookmark } from 'lucide-react'
import { redirect } from 'next/navigation'

export default async function FinalizadosPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Busca os itens da biblioteca unindo com a tabela mangas
  const { data: libraryItems } = await supabase
    .from('user_library')
    .select('*, mangas(*)')
    .eq('user_id', user.id)
    .eq('status', 'finished') // <- Mude isso nas outras páginas ('reading', 'finished')
    .order('updated_at', { ascending: false })

  return (
    <div className="space-y-8">
      <header className="border-b border-[#21262d] pb-6">
        <h1 className="text-3xl font-black text-white tracking-tight">Mangás Lidos</h1>
        <p className="text-zinc-400 mt-2">Sua lista de leitura finalizada.</p>
      </header>

      {libraryItems && libraryItems.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {libraryItems.map((item: any) => (
            <MangaCard key={item.mangas.id} {...item.mangas} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-32 text-center bg-[#0e1117] rounded-2xl border border-[#21262d] shadow-lg">
          <div className="bg-[#161b22] p-4 rounded-full mb-4">
            <Bookmark size={40} className="text-brand-primary" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Nenhum título finalizado</h2>
          <p className="text-zinc-500 max-w-sm">Depois que finalizar a leitura, clique em finalizado para marcar que já zerou aquele mangá</p>
        </div>
      )}
    </div>
  )
}