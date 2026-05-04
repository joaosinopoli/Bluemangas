import Link from 'next/link'

interface MangaCardProps {
  id: string
  title: string
  cover_url: string
  synopsis: string
}

export default function MangaCard({ id, title, cover_url, synopsis }: any) {
  return (
    <Link href={`/manga/${id}`} className="group relative flex flex-col overflow-hidden rounded-xl bg-[#161b22] border border-zinc-800 transition-all hover:border-indigo-500/50 hover:shadow-[0_0_20px_rgba(99,102,241,0.15)]">
      <div className="aspect-[3/4] overflow-hidden">
        <img src={cover_url} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" alt={title} />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-80" />
      <div className="absolute bottom-0 p-3 w-full">
        <h3 className="text-sm font-bold text-white line-clamp-1 group-hover:text-indigo-400 transition-colors">{title}</h3>
        <p className="text-[10px] text-zinc-400 line-clamp-1">{synopsis}</p>
      </div>
    </Link>
  )
}