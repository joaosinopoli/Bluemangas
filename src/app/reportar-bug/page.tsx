'use client'

import { useState } from 'react'
import { createClient } from '@/src/lib/supabase/client'
import { Bug, Send, ChevronLeft } from 'lucide-react'
import Link from 'next/link'

export default function ReportBugPage() {
  const [content, setContent] = useState('')
  const [status, setStatus] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null)
  const [loading, setLoading] = useState(false)
  
  const supabase = createClient()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setStatus({ msg: 'Enviando relatório...', type: 'info' })

    try {
      const { data: { user } } = await supabase.auth.getUser()

      // 1. Salva no Banco de Dados (Histórico)
      const { error: dbError } = await supabase.from('tickets').insert([{
        user_id: user?.id || null,
        ticket_type: 'bug',
        content: content
      }])
      if (dbError) throw dbError

      // 2. Envia para o seu E-mail via API Route
      const res = await fetch('/api/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'bug',
          content: content,
          userEmail: user?.email
        }),
      })

      if (!res.ok) throw new Error('Erro ao disparar e-mail.')

      setStatus({ msg: 'Bug reportado com sucesso! Obrigado por ajudar.', type: 'success' })
      setContent('')
    } catch (err: any) {
      setStatus({ msg: 'Houve um problema ao enviar. Tente novamente.', type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8 py-4">
      <Link href="/" className="inline-flex items-center gap-2 text-zinc-400 hover:text-white transition">
        <ChevronLeft size={20} /> Voltar
      </Link>

      <header className="border-b border-[#21262d] pb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-3 bg-orange-950/30 rounded-xl">
            <Bug className="text-orange-500" size={28} />
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">Reportar Bug</h1>
        </div>
        <p className="text-zinc-400">Encontrou algo quebrado? Descreva o problema detalhadamente.</p>
      </header>

      <form onSubmit={handleSubmit} className="bg-[#0e1117] rounded-3xl border border-[#21262d] p-8 shadow-2xl space-y-6">
        <div className="space-y-2">
          <label className="text-sm font-bold text-zinc-300">O que aconteceu?</label>
          <textarea
            required
            rows={6}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Ex: O botão de zoom não funciona no capítulo 4 do mangá X..."
            className="w-full bg-[#161b22] border border-[#30363d] p-4 rounded-2xl text-white outline-none focus:border-orange-500 transition-all resize-none"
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
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-600 py-4 font-bold text-white transition hover:bg-orange-700 disabled:opacity-50 shadow-lg shadow-orange-900/20"
        >
          <Send size={18} /> {loading ? 'Enviando...' : 'Enviar Relatório'}
        </button>
      </form>
    </div>
  )
}