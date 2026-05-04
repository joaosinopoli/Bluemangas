'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/src/lib/supabase/client'
import { Search, PlusCircle, Edit3, Trash2, FolderSync, UploadCloud, X } from 'lucide-react'
import JSZip from 'jszip'

export default function AdminDashboard() {
  const [activeView, setActiveView] = useState<'manga_list' | 'chapter_upload' | 'manga_form'>('manga_list')
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<{ text: string; type: 'info' | 'success' | 'error' } | null>(null)

  // Estados de Dados
  const [mangas, setMangas] = useState<any[]>([])
  const [editingManga, setEditingManga] = useState<any>(null) // State para saber se estamos editando
  
  // Estados Form Mangá
  const [mangaTitle, setMangaTitle] = useState('')
  const [mangaSynopsis, setMangaSynopsis] = useState('')
  const [mangaCover, setMangaCover] = useState<File | null>(null)
  const [mangaCoverPreview, setMangaCoverPreview] = useState<string>('')

  // Estados Form Capítulo (UX Melhorada)
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearchList, setShowSearchList] = useState(false)
  const [selectedManga, setSelectedManga] = useState<any>(null)
  const [chapterNumber, setChapterNumber] = useState('')
  const [zipFile, setZipFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const supabase = createClient()

  const fetchMangas = useCallback(async () => {
    const { data } = await supabase.from('mangas').select('*').order('title')
    if (data) setMangas(data)
  }, [supabase])

  useEffect(() => {
    fetchMangas()
  }, [fetchMangas])

  // Lógica de Preview da Imagem de Capa
  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setMangaCover(file)
      setMangaCoverPreview(URL.createObjectURL(file))
    }
  }

  // Prepara o formulário para edição ou criação
  const openMangaForm = (mangaToEdit?: any) => {
    setStatus(null)
    if (mangaToEdit) {
      setEditingManga(mangaToEdit)
      setMangaTitle(mangaToEdit.title)
      setMangaSynopsis(mangaToEdit.synopsis)
      setMangaCoverPreview(mangaToEdit.cover_url)
      setMangaCover(null) // Não muda a imagem a menos que selecione outra
    } else {
      setEditingManga(null)
      setMangaTitle('')
      setMangaSynopsis('')
      setMangaCoverPreview('')
      setMangaCover(null)
    }
    setActiveView('manga_form')
  }

  // --- Lógica CRUD Mangá (Criar e Editar) ---
  const handleSaveManga = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setStatus({ text: 'Salvando dados...', type: 'info' })

    try {
      let coverUrl = mangaCoverPreview // Padrão é manter o que já tem

      // Se selecionou uma nova imagem, faz upload
      if (mangaCover) {
        setStatus({ text: 'Subindo nova capa...', type: 'info' })
        const fileName = `${Date.now()}-${mangaCover.name}`
        const { error: upErr } = await supabase.storage.from('manga-assets').upload(`covers/${fileName}`, mangaCover)
        if (upErr) throw upErr
        
        const { data: { publicUrl } } = supabase.storage.from('manga-assets').getPublicUrl(`covers/${fileName}`)
        coverUrl = publicUrl
      }

      if (editingManga) {
        // Lógica de Edição
        const { error: dbErr } = await supabase
          .from('mangas')
          .update({ title: mangaTitle, synopsis: mangaSynopsis, cover_url: coverUrl })
          .eq('id', editingManga.id)
        if (dbErr) throw dbErr
        setStatus({ text: 'Mangá atualizado com sucesso!', type: 'success' })
      } else {
        // Lógica de Criação
        if (!mangaCover) throw new Error('Capa é obrigatória para novos mangás.')
        const { error: dbErr } = await supabase
          .from('mangas')
          .insert([{ title: mangaTitle, synopsis: mangaSynopsis, cover_url: coverUrl }])
        if (dbErr) throw dbErr
        setStatus({ text: 'Mangá criado com sucesso!', type: 'success' })
      }

      await fetchMangas() // Atualiza lista
      setTimeout(() => setActiveView('manga_list'), 1500) // Volta para lista

    } catch (err: any) {
      setStatus({ text: err.message || 'Erro ao salvar mangá.', type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  // --- Lógica ZIP Capítulo (Drag & Drop Funcional e Pesquisa) ---
  
  // Lógica do Drag & Drop (Arraste o zip/rar)
  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }
  const onDragLeave = () => setIsDragging(false)
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file && file.type === 'application/zip') { // Valida se é ZIP
      setZipFile(file)
    } else {
      setStatus({ text: 'Por favor, envie um arquivo .ZIP válido.', type: 'error' })
    }
  }

  const handleUploadChapter = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!zipFile || !selectedManga || !chapterNumber) {
      setStatus({text: 'Preencha todos os campos e selecione o ZIP.', type: 'error'})
      return
    }
    setLoading(true)
    setStatus({ text: 'Lendo ZIP e ordenando páginas...', type: 'info' })

    try {
      const zip = new JSZip()
      const contents = await zip.loadAsync(zipFile)
      const imageUrls: string[] = []
      
      // Filtra e ordena numericamente: 1.jpg, 2.jpg... 10.jpg
      const files = Object.keys(contents.files)
        .filter(name => !contents.files[name].dir && /.(jpg|jpeg|png|webp)$/i.test(name))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))

      for (const [index, fileName] of files.entries()) {
        setStatus({ text: `Subindo página ${index + 1} de ${files.length}...`, type: 'info' })
        const fileData = await contents.files[fileName].async('blob')
        
        // Pasta organizada: bucket/chapters/MANGA_ID/CAPITULO/PAGINA
        const storagePath = `chapters/${selectedManga.id}/${chapterNumber}/${fileName}`
        const { error: upErr } = await supabase.storage.from('manga-assets').upload(storagePath, fileData)
        if (upErr) throw upErr

        const { data: { publicUrl } } = supabase.storage.from('manga-assets').getPublicUrl(storagePath)
        imageUrls.push(publicUrl)
      }

      const { error: dbErr } = await supabase.from('chapters').insert([{
        manga_id: selectedManga.id,
        chapter_number: parseFloat(chapterNumber),
        pages_urls: imageUrls
      }])
      if (dbErr) throw dbErr

      setStatus({ text: `Capítulo ${chapterNumber} publicado com sucesso!`, type: 'success' })
      setZipFile(null)
      setChapterNumber('')
    } catch (err) {
      console.error(err)
      setStatus({ text: 'Erro crítico no processamento ou upload do capítulo.', type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  // Filtro de pesquisa para a barra de pesquisa
  const filteredMangas = mangas.filter(m => m.title.toLowerCase().includes(searchQuery.toLowerCase()))

  return (
    <div className="space-y-8">
      {/* Header Profissional do Admin */}
      <header className="flex items-center justify-between gap-4 border-b border-[#21262d] pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Centro de Comando</h1>
          <p className="text-zinc-400 mt-1">Gerencie seu catálogo e publique capítulos.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => openMangaForm()} 
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 font-semibold text-white transition hover:bg-emerald-700 text-sm shadow-md"
          >
            <PlusCircle size={18} /> Novo Mangá
          </button>
          <button 
            onClick={() => setActiveView('chapter_upload')} 
            className="flex items-center gap-2 rounded-lg bg-brand-primary px-5 py-2.5 font-semibold text-white transition hover:bg-blue-600 text-sm shadow-md"
          >
            <FolderSync size={18} /> Publicar Capítulo
          </button>
        </div>
      </header>

      {/* Componente de Status/Alerta Premium */}
      {status && (
        <div className={`rounded-xl border p-4 text-sm font-medium ${
          status.type === 'success' ? 'bg-emerald-950/40 border-emerald-800 text-emerald-300' : 
          status.type === 'error' ? 'bg-red-950/40 border-red-800 text-red-300' : 
          'bg-blue-950/40 border-blue-800 text-blue-300'
        }`}>
          {status.text}
        </div>
      )}

      {/* --- VISTA: Lista de Mangás (CRUD) --- */}
      {activeView === 'manga_list' && (
        <div className="bg-[#0e1117] rounded-2xl border border-[#21262d] p-6 shadow-xl">
          <h2 className="text-xl font-bold text-white mb-6">Mangás Cadastrados</h2>
          <div className="space-y-3">
            {mangas.map(manga => (
              <div key={manga.id} className="flex items-center justify-between gap-4 bg-[#161b22] p-4 rounded-xl border border-[#21262d] transition hover:border-[#30363d]">
                <div className="flex items-center gap-4">
                  <img src={manga.cover_url} alt={manga.title} className="h-14 w-11 rounded-md object-cover border border-[#30363d]" />
                  <div>
                    <h3 className="font-semibold text-white">{manga.title}</h3>
                    <p className="text-xs text-zinc-500 line-clamp-1 max-w-lg">{manga.synopsis}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openMangaForm(manga)} className="p-2.5 rounded-lg text-zinc-400 hover:bg-[#30363d] hover:text-white"><Edit3 size={18} /></button>
                  <button className="p-2.5 rounded-lg text-zinc-400 hover:bg-red-950/50 hover:text-red-400"><Trash2 size={18} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- VISTA: Formulário Mangá (Criar/Editar) --- */}
      {activeView === 'manga_form' && (
        <form onSubmit={handleSaveManga} className="bg-[#0e1117] rounded-2xl border border-[#21262d] p-8 shadow-xl space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold text-white">{editingManga ? 'Editar Mangá' : 'Novo Mangá'}</h2>
            <button type="button" onClick={() => setActiveView('manga_list')} className="text-zinc-500 hover:text-white p-2 rounded-lg"><X /></button>
          </div>
          
          <div className="flex gap-8">
            {/* Upload/Preview Capa Coeso */}
            <div className="w-48 shrink-0 space-y-3">
              <label className="block text-sm font-semibold text-zinc-300">Capa</label>
              {mangaCoverPreview ? (
                <img src={mangaCoverPreview} alt="Preview" className="aspect-[3/4] w-full rounded-xl object-cover border-2 border-[#30363d]" />
              ) : (
                <div className="aspect-[3/4] w-full rounded-xl bg-[#161b22] border-2 border-dashed border-[#30363d] flex items-center justify-center text-zinc-600 text-xs text-center p-4">Preview da Capa</div>
              )}
              <input type="file" accept="image/*" onChange={handleCoverChange} className="w-full text-xs text-zinc-500 file:mr-2 file:rounded file:border file:border-[#30363d] file:bg-[#161b22] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-zinc-300 hover:file:bg-[#30363d]" />
            </div>

            <div className="flex-1 space-y-5">
              <input type="text" required placeholder="Título do Mangá (ex: Solo Leveling)" value={mangaTitle} onChange={e => setMangaTitle(e.target.value)} className="w-full bg-[#161b22] border border-[#21262d] p-3.5 rounded-lg text-white" />
              <textarea required placeholder="Sinopse..." value={mangaSynopsis} onChange={e => setMangaSynopsis(e.target.value)} rows={7} className="w-full bg-[#161b22] border border-[#21262d] p-3.5 rounded-lg text-white" />
            </div>
          </div>

          <button className="w-full bg-emerald-600 p-3.5 rounded-lg font-bold text-white shadow-lg hover:bg-emerald-700 transition" disabled={loading}>{loading ? 'Processando...' : 'Salvar Alterações'}</button>
        </form>
      )}

      {/* --- VISTA: Upload de Capítulo (ZIP + Barra de Pesquisa) --- */}
      {activeView === 'chapter_upload' && (
        <form onSubmit={handleUploadChapter} className="bg-[#0e1117] rounded-2xl border border-[#21262d] p-8 shadow-xl space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold text-white">Publicar Novo Capítulo (ZIP)</h2>
            <button type="button" onClick={() => setActiveView('manga_list')} className="text-zinc-500 hover:text-white p-2 rounded-lg"><X /></button>
          </div>

          {/* UX Barra de Pesquisa de Mangá */}
          <div className="relative">
            <label className="block text-sm font-semibold text-zinc-300 mb-2">Selecionar Mangá</label>
            <div className="relative">
              <Search className="absolute left-3.5 top-3.5 text-zinc-600" size={18} />
              <input 
                type="text" 
                placeholder="Pesquisar mangá..." 
                value={selectedManga ? selectedManga.title : searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setSelectedManga(null); setShowSearchList(true); }}
                onFocus={() => setShowSearchList(true)}
                className="w-full bg-[#161b22] border border-[#21262d] pl-11 p-3.5 rounded-lg text-white"
              />
              {selectedManga && <button onClick={() => setSelectedManga(null)} className="absolute right-3 top-3 text-zinc-500 hover:text-white p-1"><X size={16}/></button>}
            </div>
            
            {showSearchList && searchQuery && !selectedManga && (
              <div className="absolute z-10 mt-1 w-full max-h-56 overflow-y-auto bg-[#161b22] border border-[#21262d] rounded-lg shadow-2xl p-2 space-y-1">
                {filteredMangas.map(m => (
                  <button key={m.id} type="button" onClick={() => { setSelectedManga(m); setShowSearchList(false); }} className="flex items-center gap-3 w-full p-2.5 rounded-lg text-left text-zinc-300 hover:bg-[#30363d] hover:text-white">
                    <img src={m.cover_url} alt="" className="h-8 w-6 object-cover rounded" /> {m.title}
                  </button>
                ))}
              </div>
            )}
          </div>

          <input type="number" step="0.1" required placeholder="Número do Capítulo (ex: 1, 2.5, 134)" value={chapterNumber} onChange={e => setChapterNumber(e.target.value)} className="w-full bg-[#161b22] border border-[#21262d] p-3.5 rounded-lg text-white" />

          {/* UX Drag & Drop Funcional */}
          <div 
            onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}
            className={`relative border-2 border-dashed rounded-2xl p-10 text-center transition ${isDragging ? 'border-brand-primary bg-blue-950/20' : 'border-[#30363d] bg-[#161b22] hover:border-[#484f58]'}`}
          >
            <input type="file" accept=".zip" onChange={e => setZipFile(e.target.files?.[0] || null)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
            <UploadCloud size={40} className={`mx-auto ${isDragging ? 'text-brand-primary' : 'text-zinc-600'}`} />
            {zipFile ? (
              <p className="mt-4 text-emerald-400 font-semibold">{zipFile.name}</p>
            ) : (
              <p className="mt-4 text-zinc-400">Arraste o arquivo <strong className="text-zinc-100">.ZIP</strong> das páginas ou clique para selecionar</p>
            )}
            <p className="text-xs text-zinc-600 mt-1">Garanta que os arquivos internos estão ordenados (ex: 01.jpg, 02.jpg...)</p>
          </div>

          <button className="w-full bg-brand-primary p-3.5 rounded-lg font-bold text-white shadow-lg hover:bg-blue-600 transition" disabled={loading}>{loading ? 'Processando Capítulo...' : 'Publicar Capítulo'}</button>
        </form>
      )}
    </div>
  )
}