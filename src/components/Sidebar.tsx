'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/src/lib/supabase/client'
import { useEffect, useState } from 'react'
import { Home, BookOpen, Bookmark, CheckCircle, Bell, Bug, LogOut, LogIn, Settings, MessageSquarePlus } from 'lucide-react'
export default function Sidebar() {
  const [user, setUser] = useState<any>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      if (user) {
        const { data } = await supabase.from('profiles').select('is_admin').eq('id', user.id).single()
        setIsAdmin(data?.is_admin || false)
      }
    }
    getUser()

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user || null)
    })
    return () => authListener.subscription.unsubscribe()
  }, [supabase.auth])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.refresh()
    router.push('/login')
  }

  const navItems = [
    { name: 'Catálogo', href: '/', icon: Home },
    { name: 'Continuar Lendo', href: '/lendo', icon: BookOpen },
    { name: 'Salvos', href: '/salvos', icon: Bookmark },
    { name: 'Finalizados', href: '/finalizados', icon: CheckCircle },
    { name: 'Lançamentos', href: '/lancamentos', icon: Bell },
    { name: 'Fazer Pedido', href: '/pedidos', icon: MessageSquarePlus }, // NOVA ABA
  ]

  // Esconde a sidebar na tela de leitura para imersão
  if (pathname.includes('/read')) return null

  return (
    <aside className="fixed left-0 top-0 hidden h-screen w-64 flex-col border-r border-[#21262d] bg-[#0b0e14] py-6 px-4 md:flex z-50">
      <div className="mb-8 px-2">
        <Link href="/" className="text-2xl font-black tracking-tighter text-white">
          ASMO<span className="text-brand-primary">TOON</span>
        </Link>
      </div>

      <nav className="flex-1 space-y-2">
        {navItems.map((item) => {
          const isActive = pathname === item.href
          const Icon = item.icon
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                isActive ? 'bg-brand-primary text-white shadow-md' : 'text-zinc-400 hover:bg-[#161b22] hover:text-white'
              }`}
            >
              <Icon size={18} /> {item.name}
            </Link>
          )
        })}

        {/* Divisor */}
        <div className="my-4 h-px w-full bg-[#21262d]" />

       <Link 
          href="/reportar-bug"
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-orange-400 transition-all hover:bg-orange-950/30 hover:text-orange-300"
        >
          <Bug size={18} /> Reportar Bug
        </Link>
      </nav>

      <div className="mt-auto border-t border-[#21262d] pt-4 px-2">
        {user ? (
          <div className="space-y-3">
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-zinc-300 truncate">{user.email}</span>
              {isAdmin && (
                <Link href="/admin" className="text-[10px] text-brand-primary hover:underline mt-1 flex items-center gap-1">
                  <Settings size={10} /> Painel Admin
                </Link>
              )}
            </div>
            <button 
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-950/40 border border-red-900/50 px-3 py-2 text-xs font-bold text-red-400 transition hover:bg-red-900/40 hover:text-red-300"
            >
              <LogOut size={14} /> Sair
            </button>
          </div>
        ) : (
          <Link 
            href="/login"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-primary px-3 py-2.5 text-sm font-bold text-white transition hover:bg-blue-600"
          >
            <LogIn size={18} /> Fazer Login
          </Link>
        )}
      </div>
    </aside>
  )
}