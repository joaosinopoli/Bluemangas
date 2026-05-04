'use client'

import { useState } from 'react'
import { createClient } from '@/src/lib/supabase/client'
import { MessageSquarePlus, Send, ChevronLeft } from 'lucide-react'
import Link from 'next/link'

export default function PedidosPage() {
  const [content, setContent] = useState('')
  const [status, setStatus] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null)
  const [loading, setLoading] = useState(false)
  
  const supabase = createClient()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setStatus({ msg: 'Enviando seu pedido...', type: 'info' })

    try {
      const { data: { user } } = await supabase.auth.getUser()

      // 1. Salva no Banco de Dados (Tabela tickets que criamos no SQL)
      const { error: dbError } = await supabase.from('tickets').insert([{
        user_id: user?.id || null,
        ticket_type: 'request',
        content: content
      }])
      if (dbError) throw dbError

      // 2. Envia para o seu E-mail via a mesma API Route do Resend
      const res = await fetch('/api/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'request',
          content: content,
          userEmail: user?.email || 'Visitante'
        }),
      })

      if (!res.ok) throw new Error('Erro ao disparar e-mail.')

      setStatus({ msg: 'Pedido enviado com sucesso! Vamos analisar com carinho.', type: 'success' })
      setContent('')
    } catch (err: any) {
      setStatus({ msg: 'Houve um problema ao enviar o pedido. Tente novamente.', type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8 py-4">
      <Link href="/" className="inline-flex items-center gap-2 text-zinc-400 hover:text-white transition">
        <ChevronLeft size={20} /> Voltar ao Catálogo
      </Link>

      <header className="border-b border-[#21262d] pb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-3 bg-blue-950/30 rounded-xl">
            <MessageSquarePlus className="text-brand-primary" size={28} />
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">Fazer Pedido</h1>
        </div>
        <p className="text-zinc-400">Não encontrou sua obra favorita? Peça para a gente adicionar!</p>
      </header>

      <form onSubmit={handleSubmit} className="bg-[#0e1117] rounded-3xl border border-[#21262d] p-8 shadow-2xl space-y-6">
        <div className="space-y-2">
          <label className="text-sm font-bold text-zinc-300">Qual mangá você quer ver aqui?</label>
          <textarea
            required
            rows={6}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Digite o nome do mangá, autor ou até um link de referência..."
            className="w-full bg-[#161b22] border border-[#30363d] p-4 rounded-2xl text-white outline-none focus:border-brand-primary transition-all resize-none"
          />
        </div>

        {status && (
          <div className={`text-sm font-medium p-4 rounded-xl border ${
            status.type === 'success' ? 'bg-emerald-950/30 border-emerald-800 text-emerald-400' : 
            status.type === 'error' ? 'bg-red-950/30 border-red-800 text-red-400' : 'bg-blue-950/30 border-blue-800 text-blue-400'
          }`}>
            {status.msg}
          </div>
        )}

        <button
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-primary py-4 font-bold text-white transition hover:bg-blue-600 disabled:opacity-50 shadow-lg shadow-blue-900/20"
        >
          <Send size={18} /> {loading ? 'Enviando...' : 'Enviar Pedido'}
        </button>
      </form>

      <footer className="text-center text-xs text-zinc-600">
        <p>Avisaremos você por e-mail assim que a obra for adicionada ao catálogo.</p>
      </footer>
    </div>
  )
}