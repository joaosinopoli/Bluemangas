'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/src/lib/supabase/client'
import { Bookmark, BookOpen, CheckCircle } from 'lucide-react'

export default function LibraryActions({ mangaId }: { mangaId: string }) {
  const [status, setStatus] = useState<'saved' | 'reading' | 'finished' | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const fetchStatus = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setLoading(false)
        return
      }

      const { data } = await supabase
        .from('user_library')
        .select('status')
        .eq('manga_id', mangaId)
        .eq('user_id', user.id)
        .single()
      
      if (data) setStatus(data.status as any)
      setLoading(false)
    }
    fetchStatus()
  }, [mangaId, supabase])

  const handleStatusChange = async (newStatus: 'saved' | 'reading' | 'finished') => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      alert('Você precisa fazer login para salvar na biblioteca.')
      return
    }

    // Se clicar no status que já está ativo, remove da biblioteca (Toggle)
    if (status === newStatus) {
      await supabase.from('user_library').delete().eq('manga_id', mangaId).eq('user_id', user.id)
      setStatus(null)
    } else {
      await supabase.from('user_library').upsert({
        user_id: user.id,
        manga_id: mangaId,
        status: newStatus,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id, manga_id' })
      setStatus(newStatus)
    }
  }

  if (loading) return <div className="h-10 animate-pulse bg-[#161b22] rounded-lg w-full"></div>

  return (
    <div className="flex gap-2 mb-6">
      <button 
        onClick={() => handleStatusChange('saved')}
        className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition border ${status === 'saved' ? 'bg-brand-primary border-brand-primary text-white' : 'bg-[#161b22] border-[#30363d] text-zinc-400 hover:text-white'}`}
      >
        <Bookmark size={18} /> Salvar
      </button>
      <button 
        onClick={() => handleStatusChange('reading')}
        className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition border ${status === 'reading' ? 'bg-orange-600 border-orange-600 text-white' : 'bg-[#161b22] border-[#30363d] text-zinc-400 hover:text-white'}`}
      >
        <BookOpen size={18} /> Lendo
      </button>
      <button 
        onClick={() => handleStatusChange('finished')}
        className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition border ${status === 'finished' ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-[#161b22] border-[#30363d] text-zinc-400 hover:text-white'}`}
      >
        <CheckCircle size={18} /> Finalizado
      </button>
    </div>
  )
}