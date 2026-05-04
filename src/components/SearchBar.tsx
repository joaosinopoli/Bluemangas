'use client'

import { Search } from 'lucide-react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useState, useEffect } from 'react'

export default function SearchBar() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const [query, setQuery] = useState(searchParams.get('q') || '')

  useEffect(() => {
    // Timer para aguardar o usuário parar de digitar (500ms)
    const delayDebounceFn = setTimeout(() => {
      if (query.trim()) {
        router.push(`/?q=${encodeURIComponent(query)}`)
      } else if (pathname === '/') {
        // Se apagou tudo e está na home, limpa a URL
        router.push('/')
      }
    }, 500)

    return () => clearTimeout(delayDebounceFn)
  }, [query, router, pathname])

  return (
    <div className="relative w-full max-w-md">
      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" size={18} />
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Pesquisar por título ou sinopse..."
        className="w-full rounded-full bg-[#161b22] border border-[#21262d] py-3 pl-12 pr-4 text-sm text-white outline-none transition focus:border-brand-primary focus:ring-1 focus:ring-brand-primary shadow-sm"
      />
    </div>
  )
}