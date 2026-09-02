'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/src/lib/supabase/client'
import { useEffect, useState, useRef } from 'react'
import { Search, LogIn, UserCircle, LogOut, X } from 'lucide-react'

export default function Navbar() {
  const [user, setUser] = useState<any>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  
  // --- Estados da Busca em Tempo Real ---
  const [searchQuery, setSearchQuery] = useState('')
  const [allMangas, setAllMangas] = useState<any[]>([]) // Guarda os dados básicos para filtro rápido
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [showDropdown, setShowDropdown] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)

  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  // 1. Carrega o Usuário
  useEffect(() => {
    const getUserData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      if (user) {
        const { data } = await supabase.from('profiles').select('is_admin').eq('id', user.id).single()
        setIsAdmin(data?.is_admin || false)
      }
    }
    getUserData()
  }, [supabase])

  // 2. Carrega as Obras (Apenas dados leves) para a Pesquisa Rápida
  useEffect(() => {
    const fetchMangasForSearch = async () => {
      const { data } = await supabase.from('mangas').select('id, title, cover_url, genres')
      if (data) setAllMangas(data)
    }
    fetchMangasForSearch()
  }, [supabase])

  // 3. Lógica de Filtragem (Título OU Categoria)
  useEffect(() => {
    if (searchQuery.trim().length >= 1) {
      const lowerQuery = searchQuery.toLowerCase()
      
      const filtered = allMangas.filter(m => {
        const matchTitle = m.title.toLowerCase().includes(lowerQuery)
        // Verifica se alguma das categorias bate com o que foi digitado
        const matchGenre = m.genres?.some((g: string) => g.toLowerCase().includes(lowerQuery))
        
        return matchTitle || matchGenre
      })
      
      setSearchResults(filtered.slice(0, 6)) // Limita a 6 resultados para não quebrar a tela
      setShowDropdown(true)
    } else {
      setSearchResults([])
      setShowDropdown(false)
    }
  }, [searchQuery, allMangas])

  // 4. Fecha o dropdown se o utilizador clicar fora dele
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.refresh()
    router.push('/login')
  }

  const navLinks = [
    { name: 'Início', href: '/' },
    { name: 'Catálogo', href: '/series' },
    { name: 'Lançamentos', href: '/lancamentos' },
    { name: 'Biblioteca', href: '/salvos' },
    { name: 'Suporte', href: '/reportar-bug' },
  ]

  if (pathname.includes('/read')) return null

  return (
    <nav className="sticky top-0 z-50 w-full bg-[#090a0f]/95 backdrop-blur-md border-b border-[#1c1e26] shadow-xl">
      <div className="max-w-[1400px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
        
        {/* LOGO E LINKS */}
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center shadow-[0_0_10px_rgba(37,99,235,0.5)]">
              <span className="text-white font-black text-xs">BM</span>
            </div>
            <span className="text-xl font-black text-white hidden sm:block">BLUE<span className="text-blue-500">MANGAS</span></span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            {navLinks.map(link => (
              <Link key={link.name} href={link.href} className={`text-sm font-medium transition-colors hover:text-white ${pathname === link.href ? 'text-white' : 'text-zinc-400'}`}>
                {link.name}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4">
          
          {/* BARRA DE PESQUISA EM TEMPO REAL */}
          <div className="relative hidden sm:block w-72" ref={searchRef}>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => searchQuery.trim().length > 0 && setShowDropdown(true)}
              placeholder="Pesquisar obras ou categorias..." 
              className="w-full bg-[#111319] border border-[#1c1e26] rounded-full py-2 pl-10 pr-10 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
            />
            {/* Botão de limpar busca */}
            {searchQuery && (
              <button onClick={() => {setSearchQuery(''); setShowDropdown(false)}} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition">
                <X size={16} />
              </button>
            )}

            {/* DROPDOWN FLUTUANTE DOS RESULTADOS */}
            {showDropdown && (
              <div className="absolute top-full mt-2 right-0 w-full lg:w-[350px] bg-[#111319] border border-[#1c1e26] rounded-2xl shadow-2xl overflow-hidden flex flex-col z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                {searchResults.length > 0 ? (
                  <div className="max-h-96 overflow-y-auto custom-scrollbar p-2 space-y-1">
                    <div className="px-3 pt-2 pb-1 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Resultados Instantâneos</div>
                    {searchResults.map(m => (
                      <Link 
                        key={m.id} 
                        href={`/manga/${m.id}`}
                        onClick={() => { setShowDropdown(false); setSearchQuery(''); }}
                        className="flex items-center gap-3 p-2 rounded-xl hover:bg-[#1c1e26] transition group"
                      >
                        <img src={m.cover_url} alt={m.title} className="w-12 h-16 object-cover rounded-md border border-[#2a2d39]" />
                        <div className="flex flex-col justify-center flex-1">
                          <span className="text-sm font-bold text-white group-hover:text-blue-400 transition line-clamp-1">{m.title}</span>
                          <div className="flex gap-1 mt-1 flex-wrap">
                            {m.genres?.slice(0, 3).map((g: string) => (
                              <span key={g} className="text-[9px] bg-[#090a0f] text-zinc-400 px-1.5 py-0.5 rounded border border-[#1c1e26]">{g}</span>
                            ))}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 text-center">
                    <p className="text-zinc-500 text-sm">Nenhuma obra encontrada para</p>
                    <p className="text-white font-bold mt-1 line-clamp-1">"{searchQuery}"</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ÁREA DO USUÁRIO */}
          {user ? (
            isAdmin ? (
              <Link href="/admin" className="flex items-center gap-2 bg-[#1c1e26] hover:bg-[#252833] transition px-4 py-1.5 rounded-full text-sm font-semibold text-white border border-[#2a2d39]">
                <UserCircle size={18} /> Admin
              </Link>
            ) : (
              <button onClick={handleLogout} className="flex items-center gap-2 bg-red-950/40 hover:bg-red-900/50 transition px-4 py-1.5 rounded-full text-sm font-semibold text-red-400 border border-red-900/30">
                <LogOut size={16} /> Sair
              </button>
            )
          ) : (
            <Link href="/login" className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 transition px-4 py-1.5 rounded-full text-sm font-semibold text-white">
              <LogIn size={16} /> Entrar
            </Link>
          )}
        </div>
      </div>
    </nav>
  )
}