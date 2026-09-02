'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/src/lib/supabase/client'
import { PlusCircle, FolderSync, Edit3, Image as ImageIcon, X, Search, LayoutTemplate, Trash2, ArrowUp, ArrowDown } from 'lucide-react'
import JSZip from 'jszip'

export default function AdminDashboard() {
  const router = useRouter()
  const supabase = createClient()

  const [isAdminAuth, setIsAdminAuth] = useState<boolean | null>(null)
  const [activeView, setActiveView] = useState<'list' | 'manga_form' | 'chapter_form' | 'home_config'>('list')
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState('')
  
  const [mangas, setMangas] = useState<any[]>([])
  const [allCategories, setAllCategories] = useState<any[]>([])
  const [homeFeatured, setHomeFeatured] = useState<any[]>([])
  const [homeSections, setHomeSections] = useState<any[]>([])

  const [title, setTitle] = useState('')
  const [synopsis, setSynopsis] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [cover, setCover] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [selectedGenres, setSelectedGenres] = useState<string[]>([])
  const [catSearch, setCatSearch] = useState('')

  // Configuração Dinâmica da Home
  const [newSectionTitle, setNewSectionTitle] = useState('')
  const [newSectionType, setNewSectionType] = useState('genre')
  const [newSectionGenre, setNewSectionGenre] = useState('')
  const [newSectionDays, setNewSectionDays] = useState(30)

  const [searchManga, setSearchManga] = useState('')
  const [selectedManga, setSelectedManga] = useState<any>(null)
  const [chapterNum, setChapterNum] = useState('')
  const [zip, setZip] = useState<File | null>(null)

  useEffect(() => {
    const checkAdminAndLoadData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return router.push('/')
      const { data: profile } = await supabase.from('profiles').select('is_admin').eq('id', user.id).single()
      if (!profile?.is_admin) return router.push('/')
      setIsAdminAuth(true)
      await loadAllData()
    }
    checkAdminAndLoadData()
  }, [router, supabase])

  const loadAllData = async () => {
    const { data: m } = await supabase.from('mangas').select('*').order('title')
    const { data: c } = await supabase.from('categories').select('*').order('name')
    const { data: f } = await supabase.from('home_featured').select('*, mangas(*)').order('order_index')
    const { data: s } = await supabase.from('home_sections').select('*').order('order_index')
    
    if (m) setMangas(m)
    if (c) setAllCategories(c)
    if (f) setHomeFeatured(f)
    if (s) setHomeSections(s)
  }

  // --- LÓGICA DE ORDENAÇÃO E SEÇÕES ---
  const addSection = async () => {
    if (!newSectionTitle) return
    await supabase.from('home_sections').insert([{ 
      title: newSectionTitle, 
      section_type: newSectionType,
      genre_filter: newSectionType === 'genre' ? newSectionGenre : null, 
      days_limit: newSectionType === 'latest_added' ? newSectionDays : null,
      order_index: homeSections.length 
    }])
    setNewSectionTitle('')
    await loadAllData()
  }

  const removeSection = async (id: string) => {
    await supabase.from('home_sections').delete().eq('id', id)
    await loadAllData()
  }

  const moveSection = async (index: number, direction: -1 | 1) => {
    const current = homeSections[index]
    const swap = homeSections[index + direction]
    if (!swap) return

    await supabase.from('home_sections').update({ order_index: swap.order_index }).eq('id', current.id)
    await supabase.from('home_sections').update({ order_index: current.order_index }).eq('id', swap.id)
    await loadAllData()
  }

  const addFeatured = async (mangaId: string) => {
    if (!mangaId) return
    await supabase.from('home_featured').insert([{ manga_id: mangaId, order_index: homeFeatured.length }])
    await loadAllData()
  }

  const removeFeatured = async (id: string) => {
    await supabase.from('home_featured').delete().eq('id', id)
    await loadAllData()
  }

  // --- LÓGICA DE CATEGORIAS ---
  const handleCreateCategory = async () => {
    if (!catSearch.trim()) return
    const newCat = catSearch.trim()
    const { data, error } = await supabase.from('categories').insert([{ name: newCat }]).select().single()
    if (!error && data) {
      setAllCategories([...allCategories, data])
      setSelectedGenres([...selectedGenres, data.name])
      setCatSearch('')
    } else {
      alert('Erro ao criar categoria. É possível que já exista.')
    }
  }

  const toggleGenre = (genre: string) => {
    if (selectedGenres.includes(genre)) setSelectedGenres(selectedGenres.filter(g => g !== genre))
    else setSelectedGenres([...selectedGenres, genre])
    setCatSearch('')
  }

  // --- LÓGICA DE MANGÁ ---
  const handleManga = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    let finalCoverUrl = editingId ? mangas.find((m: any) => m.id === editingId)?.cover_url : ''
    
    if (cover) {
      const name = `${Date.now()}-${cover.name}`
      await supabase.storage.from('manga-assets').upload(`covers/${name}`, cover)
      finalCoverUrl = supabase.storage.from('manga-assets').getPublicUrl(`covers/${name}`).data.publicUrl
    }

    if (!finalCoverUrl) {
      alert("A imagem de capa é obrigatória!")
      setLoading(false)
      return
    }

    const payload = { title, synopsis, genres: selectedGenres, cover_url: finalCoverUrl }
    if (editingId) await supabase.from('mangas').update(payload).eq('id', editingId)
    else await supabase.from('mangas').insert([payload])
    
    await loadAllData()
    setLoading(false)
    setActiveView('list')
  }

  // --- LÓGICA DE CAPÍTULO ---
  const handleChapter = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!zip || !selectedManga) return
    setLoading(true)
    setStatus('A processar o ficheiro ZIP...')
    try {
      const jszip = new JSZip()
      const content = await jszip.loadAsync(zip)
      const urls: string[] = []
      const files = Object.keys(content.files).filter(f => !content.files[f].dir && /\.(jpg|jpeg|png|webp)$/i.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      
      for (const [i, f] of files.entries()) {
        setStatus(`Envio da página ${i + 1}/${files.length}...`)
        const blob = await content.files[f].async('blob')
        const path = `chapters/${selectedManga.id}/${chapterNum}/${f}`
        await supabase.storage.from('manga-assets').upload(path, blob)
        urls.push(supabase.storage.from('manga-assets').getPublicUrl(path).data.publicUrl)
      }
      
      await supabase.from('chapters').insert([{ manga_id: selectedManga.id, chapter_number: parseFloat(chapterNum), pages_urls: urls }])
      setStatus('Capítulo publicado com sucesso!')
    } catch (error) { 
      setStatus('Ocorreu um erro ao processar o ficheiro ZIP.') 
    }
    setLoading(false)
  }

  const openEditForm = (m: any) => {
    setEditingId(m.id)
    setTitle(m.title)
    setSynopsis(m.synopsis)
    setSelectedGenres(m.genres || [])
    setCoverPreview(m.cover_url)
    setCover(null)
    setActiveView('manga_form')
  }

  if (isAdminAuth === null) return <div className="h-screen bg-[#090a0f]" />

  const filteredCategories = allCategories.filter((c: any) => c.name.toLowerCase().includes(catSearch.toLowerCase()))
  const exactMatchExists = allCategories.some((c: any) => c.name.toLowerCase() === catSearch.toLowerCase().trim())

  return (
    <div className="space-y-6 max-w-6xl mx-auto pt-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-[#1c1e26] pb-4">
        <h1 className="text-3xl font-black text-white uppercase tracking-tighter">Gestão Bluemangas</h1>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setActiveView('home_config')} className={`px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold transition ${activeView === 'home_config' ? 'bg-indigo-600 text-white' : 'bg-[#1c1e26] text-zinc-400 hover:text-white'}`}>
            <LayoutTemplate size={16}/> Configurar Home
          </button>
          <button onClick={() => { setEditingId(null); setTitle(''); setSynopsis(''); setSelectedGenres([]); setCoverPreview(null); setActiveView('manga_form') }} className={`px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold transition ${activeView === 'manga_form' ? 'bg-blue-600 text-white' : 'bg-[#1c1e26] text-zinc-400 hover:text-white'}`}>
            <PlusCircle size={16}/> Nova Obra
          </button>
          <button onClick={() => setActiveView('chapter_form')} className={`px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold transition ${activeView === 'chapter_form' ? 'bg-emerald-600 text-white' : 'bg-[#1c1e26] text-zinc-400 hover:text-white'}`}>
            <FolderSync size={16}/> Novo Capítulo
          </button>
        </div>
      </div>

      {activeView === 'home_config' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-[#111319] p-6 rounded-2xl border border-[#1c1e26] space-y-4 shadow-xl">
            <h2 className="text-xl font-bold text-white flex items-center gap-2"><ImageIcon size={20} className="text-blue-500"/> Banner Principal (Topo)</h2>
            <div className="space-y-2">
              {homeFeatured.map((f: any) => (
                <div key={f.id} className="flex items-center justify-between bg-[#090a0f] p-3 rounded-xl border border-[#1c1e26]">
                  <span className="text-sm font-medium text-zinc-300">{f.mangas?.title}</span>
                  <button onClick={() => removeFeatured(f.id)} className="text-red-500 hover:bg-red-500/10 p-1.5 rounded-lg"><Trash2 size={16}/></button>
                </div>
              ))}
            </div>
            <select onChange={(e) => addFeatured(e.target.value)} className="w-full bg-[#1c1e26] border border-[#2a2d39] p-3 rounded-xl text-sm outline-none text-white">
              <option value="">+ Adicionar ao Banner</option>
              {mangas.map((m: any) => <option key={m.id} value={m.id}>{m.title}</option>)}
            </select>
          </div>

          <div className="bg-[#111319] p-6 rounded-2xl border border-[#1c1e26] space-y-4 shadow-xl">
            <h2 className="text-xl font-bold text-white flex items-center gap-2"><LayoutTemplate size={20} className="text-emerald-500"/> Ordem das Fileiras</h2>
            
            <div className="space-y-2">
              {homeSections.map((s: any, index: number) => (
                <div key={s.id} className="flex items-center gap-2 bg-[#090a0f] p-2 rounded-xl border border-[#1c1e26]">
                  <div className="flex flex-col gap-1">
                    <button disabled={index === 0} onClick={() => moveSection(index, -1)} className="text-zinc-500 hover:text-white disabled:opacity-30"><ArrowUp size={14}/></button>
                    <button disabled={index === homeSections.length - 1} onClick={() => moveSection(index, 1)} className="text-zinc-500 hover:text-white disabled:opacity-30"><ArrowDown size={14}/></button>
                  </div>
                  <div className="flex-1 px-2">
                    <p className="text-sm font-bold text-white">{s.title}</p>
                    <p className="text-[10px] text-zinc-500 uppercase">
                      {s.section_type === 'genre' && `Categoria: ${s.genre_filter}`}
                      {s.section_type === 'latest_added' && `Lançamentos (${s.days_limit} dias)`}
                      {s.section_type === 'latest_updates' && `Últimas Atualizações`}
                      {s.section_type === 'continue_reading' && `Continuar Lendo`}
                      {s.section_type === 'saved' && `Obras Salvas`}
                    </p>
                  </div>
                  <button onClick={() => removeSection(s.id)} className="text-red-500 hover:bg-red-500/10 p-2 rounded-lg"><Trash2 size={16}/></button>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-[#1c1e26] space-y-3">
              <input value={newSectionTitle} onChange={e => setNewSectionTitle(e.target.value)} placeholder="Título da Fileira..." className="w-full bg-[#1c1e26] p-3 rounded-xl text-sm border border-[#2a2d39] text-white outline-none"/>
              
              <select value={newSectionType} onChange={e => setNewSectionType(e.target.value)} className="w-full bg-[#1c1e26] p-3 rounded-xl text-sm border border-[#2a2d39] text-white outline-none">
                <option value="genre">Filtrar por Categoria</option>
                <option value="latest_added">Obras Novas (Lançamentos)</option>
                <option value="latest_updates">Capítulos Novos (Atualizações)</option>
                <option value="continue_reading">Continuar Lendo (Usuário)</option>
                <option value="saved">Obras Salvas (Usuário)</option>
              </select>

              {newSectionType === 'genre' && (
                <select value={newSectionGenre} onChange={e => setNewSectionGenre(e.target.value)} className="w-full bg-[#1c1e26] p-3 rounded-xl text-sm border border-[#2a2d39] text-white outline-none">
                  <option value="">Selecione a Categoria...</option>
                  {allCategories.map((c: any) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              )}

              {newSectionType === 'latest_added' && (
                <input type="number" value={newSectionDays} onChange={e => setNewSectionDays(parseInt(e.target.value))} placeholder="Quantos dias retroativos?" className="w-full bg-[#1c1e26] p-3 rounded-xl text-sm border border-[#2a2d39] text-white outline-none"/>
              )}

              <button onClick={addSection} className="w-full bg-emerald-600 hover:bg-emerald-700 py-3 rounded-xl font-bold text-sm text-white transition">Adicionar Fileira</button>
            </div>
          </div>
        </div>
      )}

      {activeView === 'list' && (
        <div className="bg-[#111319] border border-[#1c1e26] rounded-2xl overflow-hidden shadow-xl">
          {mangas.map((m: any) => (
            <div key={m.id} className="flex items-center justify-between p-4 border-b border-[#1c1e26] last:border-0 hover:bg-[#161821] transition">
              <div className="flex items-center gap-4">
                <img src={m.cover_url} className="w-12 h-16 object-cover rounded-md border border-[#2a2d39]"/> 
                <div>
                  <h3 className="font-bold text-white">{m.title}</h3>
                  <div className="flex gap-1 mt-1 flex-wrap">
                    {m.genres?.map((g: string) => <span key={g} className="text-[10px] bg-[#1c1e26] text-zinc-400 px-2 py-0.5 rounded">{g}</span>)}
                  </div>
                </div>
              </div>
              <button className="p-2.5 text-zinc-400 hover:text-white hover:bg-blue-600 rounded-lg transition" onClick={() => openEditForm(m)}><Edit3 size={18}/></button>
            </div>
          ))}
          {mangas.length === 0 && <div className="p-10 text-center text-zinc-500">Nenhuma obra cadastrada.</div>}
        </div>
      )}

      {activeView === 'manga_form' && (
        <form onSubmit={handleManga} className="bg-[#111319] p-8 rounded-2xl border border-[#1c1e26] shadow-xl space-y-6">
          <div className="flex justify-between items-center mb-2 border-b border-[#1c1e26] pb-4">
            <h2 className="text-2xl font-black text-white">{editingId ? 'Editar Obra' : 'Cadastrar Nova Obra'}</h2>
            <button type="button" onClick={() => setActiveView('list')} className="text-zinc-500 hover:text-white p-1"><X size={20}/></button>
          </div>
          
          <div className="flex flex-col md:flex-row gap-8">
            <div className="w-full md:w-64 shrink-0 space-y-2">
              <label className="text-sm font-bold text-zinc-300">Capa da Obra</label>
              <div className="relative aspect-[3/4] w-full rounded-xl overflow-hidden bg-[#090a0f] border-2 border-dashed border-[#2a2d39] hover:border-blue-500 transition group cursor-pointer flex flex-col items-center justify-center">
                {coverPreview ? (
                  <img src={coverPreview} className="absolute inset-0 w-full h-full object-cover" alt="Preview" />
                ) : (
                  <div className="text-center p-4">
                    <ImageIcon className="mx-auto text-zinc-600 mb-2 group-hover:text-blue-500 transition" size={32} />
                    <span className="text-xs text-zinc-500 font-medium">Clique ou arraste a capa aqui</span>
                  </div>
                )}
                <input type="file" accept="image/*" onChange={(e) => {
                  const f = e.target.files?.[0]; if(f) { setCover(f); setCoverPreview(URL.createObjectURL(f)) }
                }} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
              </div>
            </div>

            <div className="flex-1 space-y-5">
              <div>
                <label className="text-sm font-bold text-zinc-300 mb-1 block">Título</label>
                <input required value={title} onChange={e => setTitle(e.target.value)} placeholder="Ex: Solo Leveling" className="w-full bg-[#090a0f] p-3.5 rounded-xl border border-[#1c1e26] text-white outline-none focus:border-blue-500 transition"/>
              </div>

              <div>
                <label className="text-sm font-bold text-zinc-300 mb-1 block">Categorias (Gêneros)</label>
                <div className="flex flex-wrap gap-2 mb-2 min-h-[32px]">
                  {selectedGenres.map(genre => (
                    <span key={genre} className="bg-blue-600 text-white px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1">
                      {genre} <X size={12} className="cursor-pointer hover:text-red-300" onClick={() => toggleGenre(genre)}/>
                    </span>
                  ))}
                  {selectedGenres.length === 0 && <span className="text-xs text-zinc-500 italic mt-1">Nenhuma categoria selecionada</span>}
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
                  <input value={catSearch} onChange={e => setCatSearch(e.target.value)} placeholder="Pesquisar ou adicionar categoria..." className="w-full bg-[#090a0f] py-3 pl-9 pr-4 rounded-xl border border-[#1c1e26] text-white outline-none focus:border-blue-500 transition text-sm"/>
                  {catSearch && (
                    <div className="absolute z-20 top-full mt-1 w-full bg-[#111319] border border-[#1c1e26] rounded-xl shadow-2xl max-h-48 overflow-y-auto p-1">
                      {filteredCategories.map((c: any) => (
                        <button key={c.id} type="button" onClick={() => toggleGenre(c.name)} className="w-full text-left px-3 py-2 text-sm text-zinc-300 hover:bg-[#1c1e26] hover:text-white rounded-lg flex justify-between">
                          {c.name} {selectedGenres.includes(c.name) && <span className="text-xs text-blue-500 font-bold">Adicionado</span>}
                        </button>
                      ))}
                      {!exactMatchExists && catSearch.trim() !== '' && (
                        <button type="button" onClick={handleCreateCategory} className="w-full text-left px-3 py-2 text-sm text-blue-400 font-bold hover:bg-blue-900/30 rounded-lg flex items-center gap-2 border-t border-[#1c1e26] mt-1 pt-2">
                          <PlusCircle size={14} /> Criar categoria "{catSearch}"
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="text-sm font-bold text-zinc-300 mb-1 block">Sinopse</label>
                <textarea required value={synopsis} onChange={e => setSynopsis(e.target.value)} placeholder="Descreva a história..." className="w-full bg-[#090a0f] p-3.5 rounded-xl border border-[#1c1e26] text-white outline-none focus:border-blue-500 transition resize-none" rows={6}/>
              </div>
            </div>
          </div>

          <button className="w-full bg-blue-600 hover:bg-blue-700 py-4 rounded-xl font-bold text-white transition disabled:opacity-50" disabled={loading}>
            {loading ? 'A guardar informações...' : 'Confirmar e Guardar Obra'}
          </button>
        </form>
      )}

      {activeView === 'chapter_form' && (
        <form onSubmit={handleChapter} className="bg-[#111319] p-8 rounded-2xl border border-[#1c1e26] shadow-xl space-y-6 max-w-2xl mx-auto">
          <div className="flex justify-between items-center mb-2 border-b border-[#1c1e26] pb-4">
            <h2 className="text-2xl font-black text-white">Publicar Novo Capítulo</h2>
            <button type="button" onClick={() => setActiveView('list')} className="text-zinc-500 hover:text-white p-1"><X size={20}/></button>
          </div>
          
          <div>
            <label className="text-sm font-bold text-zinc-300 mb-1 block">Selecione a Obra</label>
            <input value={searchManga} onChange={e => setSearchManga(e.target.value)} placeholder="Pesquisar Obra..." className="w-full bg-[#090a0f] p-3.5 rounded-xl border border-[#1c1e26] text-white outline-none focus:border-blue-500 transition"/>
            {searchManga && !selectedManga && (
              <div className="mt-1 max-h-40 overflow-y-auto rounded-xl bg-[#090a0f] border border-[#1c1e26]">
                {mangas.filter((m: any) => m.title.toLowerCase().includes(searchManga.toLowerCase())).map((m: any) => (
                  <button key={m.id} type="button" onClick={() => { setSelectedManga(m); setSearchManga(''); }} className="block w-full text-left p-3 border-b border-[#1c1e26] hover:bg-[#1c1e26] text-zinc-300 transition">
                    {m.title}
                  </button>
                ))}
              </div>
            )}
            {selectedManga && (
              <div className="mt-2 flex items-center justify-between bg-blue-900/20 border border-blue-900/50 p-3 rounded-xl">
                <span className="font-bold text-blue-400">{selectedManga.title}</span>
                <button type="button" onClick={() => setSelectedManga(null)} className="text-blue-400 hover:text-white"><X size={16}/></button>
              </div>
            )}
          </div>

          <div>
            <label className="text-sm font-bold text-zinc-300 mb-1 block">Número do Capítulo</label>
            <input required value={chapterNum} onChange={e => setChapterNum(e.target.value)} type="number" step="0.1" placeholder="Ex: 1, 15, 22.5" className="w-full bg-[#090a0f] p-3.5 rounded-xl border border-[#1c1e26] text-white outline-none focus:border-blue-500 transition"/>
          </div>

          <div>
            <label className="text-sm font-bold text-zinc-300 mb-1 block">Ficheiro .ZIP com as Imagens</label>
            <div className="relative border-2 border-dashed border-[#2a2d39] hover:border-blue-500 transition bg-[#090a0f] p-10 text-center rounded-xl group">
              <input required type="file" accept=".zip" onChange={e => setZip(e.target.files?.[0] || null)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"/>
              <FolderSync className="mx-auto text-zinc-600 mb-3 group-hover:text-blue-500 transition" size={40} />
              {zip ? <p className="text-blue-400 font-bold">{zip.name}</p> : <p className="text-white font-bold">Arraste ou clique para enviar o ZIP</p>}
            </div>
          </div>

          {status && <div className="p-4 rounded-xl text-sm font-bold text-center bg-blue-950/40 text-blue-400 border border-blue-900/50">{status}</div>}

          <button className="w-full bg-emerald-600 hover:bg-emerald-700 py-4 rounded-xl font-bold text-white transition disabled:opacity-50 shadow-lg shadow-emerald-900/20" disabled={loading}>
            {loading ? 'A processar as imagens e a enviar...' : 'Publicar Capítulo'}
          </button>
        </form>
      )}
    </div>
  )
}