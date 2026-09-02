'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/src/lib/supabase/client'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const router = useRouter()
  const supabase = createClient()

  const handleAuth = async (action: 'login' | 'signup', e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      if (action === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        alert('Conta criada! Você já pode fazer login.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        router.refresh()
        router.push('/')
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 inline-flex items-center gap-2 text-zinc-400 hover:text-white transition">
          <ChevronLeft size={18} /> Voltar
        </Link>
        
        <div className="rounded-3xl bg-[#0e1117] border border-[#21262d] p-8 md:p-10 shadow-2xl">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-black tracking-tighter text-white">
              BLUE<span className="text-brand-primary">MANGAS</span>
            </h1>
            <p className="text-sm text-zinc-400 mt-2">Acesse seu catálogo e continue de onde parou.</p>
          </div>
          
          {error && ( 
            <div className="mb-6 rounded-xl bg-red-950/50 border border-red-900/50 p-4 text-sm font-medium text-red-400 text-center">
              {error}
            </div>
          )}

          <form className="space-y-5">
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-zinc-500">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl bg-[#161b22] border border-[#30363d] px-4 py-3.5 text-white transition focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none"
                placeholder="seu@email.com"
              />
            </div>
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-zinc-500">Senha</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl bg-[#161b22] border border-[#30363d] px-4 py-3.5 text-white transition focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none"
                placeholder="••••••••"
              />
            </div>

            <div className="pt-4 space-y-3">
              <button
                onClick={(e) => handleAuth('login', e)}
                disabled={loading}
                className="w-full rounded-xl bg-brand-primary py-3.5 font-bold text-white transition hover:bg-blue-600 disabled:opacity-50"
              >
                {loading ? 'Carregando...' : 'Entrar na Plataforma'}
              </button>
              
              <div className="relative flex items-center py-2">
                <div className="flex-grow border-t border-[#30363d]"></div>
                <span className="flex-shrink-0 mx-4 text-xs text-zinc-500 font-medium uppercase tracking-wider">ou</span>
                <div className="flex-grow border-t border-[#30363d]"></div>
              </div>

              <button
                onClick={(e) => handleAuth('signup', e)}
                disabled={loading}
                className="w-full rounded-xl border border-[#30363d] bg-transparent py-3.5 font-bold text-zinc-300 transition hover:bg-[#161b22] hover:text-white disabled:opacity-50"
              >
                Criar uma nova conta
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}