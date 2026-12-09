import { useEffect, useState } from 'react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import Spinner from '../../components/Spinner'
import { Plus, Trash2, ChevronUp, ChevronDown, Eye } from 'lucide-react'

const SECTION_TYPES = ['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faq', 'contact']

const defaultContent = {
  about: { text: '' },
  schedule: { items: [{ time: '', title: '', description: '' }] },
  speakers: { items: [{ name: '', role: '', bio: '' }] },
  sponsors: { items: [{ name: '', tier: '' }] },
  venue: { address: '', map_link: '', details: '' },
  faq: { items: [{ question: '', answer: '' }] },
  contact: { email: '', phone: '', website: '' },
}

export default function LandingBuilder({ eventId }) {
  const [lp, setLp] = useState(null)
  const [sections, setSections] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState(false)

  const load = async () => {
    const [lpRes, secRes] = await Promise.all([
      api.get(`/events/${eventId}/landing/`),
      api.get(`/events/${eventId}/landing/sections/`),
    ])
    setLp(lpRes.data)
    setSections(secRes.data)
    setLoading(false)
  }

  useEffect(() => { load() }, [eventId])

  const saveLp = async () => {
    setSaving(true)
    try {
      await api.patch(`/events/${eventId}/landing/`, lp)
      toast.success('Landing page saved')
    } catch { toast.error('Failed') }
    finally { setSaving(false) }
  }

  const addSection = async type => {
    try {
      const { data } = await api.post(`/events/${eventId}/landing/sections/`, {
        section_type: type, title: type.charAt(0).toUpperCase() + type.slice(1),
        content: defaultContent[type] || {}, order: sections.length,
      })
      setSections(s => [...s, data])
    } catch { toast.error('Failed to add section') }
  }

  const deleteSection = async id => {
    await api.delete(`/events/${eventId}/landing/sections/${id}/`)
    setSections(s => s.filter(x => x.id !== id))
  }

  const moveSection = async (idx, dir) => {
    const newSecs = [...sections]
    const target = idx + dir
    if (target < 0 || target >= newSecs.length) return
    ;[newSecs[idx], newSecs[target]] = [newSecs[target], newSecs[idx]]
    setSections(newSecs)
    await api.post(`/events/${eventId}/landing/sections/reorder/`, { order: newSecs.map(s => s.id) })
  }

  const updateSection = async (id, updates) => {
    setSections(s => s.map(x => x.id === id ? {...x, ...updates} : x))
    try {
      await api.patch(`/events/${eventId}/landing/sections/${id}/`, updates)
      return true
    } catch { toast.error('Failed to save section') }
    return false
  }

  if (loading) return <Spinner/>

  if (preview) return <LandingPreview lp={lp} sections={sections} onClose={() => setPreview(false)}/>

  return (
    <div className="space-y-6">
      {/* Appearance */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-semibold text-gray-700">Page Appearance</h2>
          <div className="flex gap-2">
            <button onClick={() => setPreview(true)} className="flex items-center gap-1 text-sm border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50">
              <Eye size={14}/> Preview
            </button>
            <button onClick={saveLp} disabled={saving} className="text-sm bg-indigo-600 text-white px-4 py-1.5 rounded-lg hover:bg-indigo-700 disabled:opacity-60">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Page Heading</label>
            <input value={lp.heading} onChange={e => setLp(l => ({...l, heading: e.target.value}))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Primary Color</label>
            <div className="flex gap-2 items-center">
              <input type="color" value={lp.primary_color} onChange={e => setLp(l => ({...l, primary_color: e.target.value}))}
                className="h-9 w-16 rounded border border-gray-300 cursor-pointer"/>
              <span className="text-sm text-gray-600">{lp.primary_color}</span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Secondary Color</label>
            <div className="flex gap-2 items-center">
              <input type="color" value={lp.secondary_color} onChange={e => setLp(l => ({...l, secondary_color: e.target.value}))}
                className="h-9 w-16 rounded border border-gray-300 cursor-pointer"/>
              <span className="text-sm text-gray-600">{lp.secondary_color}</span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Font Family</label>
            <select value={lp.font_family} onChange={e => setLp(l => ({...l, font_family: e.target.value}))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
              {['Inter', 'Roboto', 'Poppins', 'Montserrat', 'Open Sans'].map(f => <option key={f}>{f}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Template</label>
            <select value={lp.template} onChange={e => setLp(l => ({...l, template: e.target.value}))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <option value="modern">Modern</option>
              <option value="minimal">Minimal</option>
            </select>
          </div>
        </div>
        <div className="mt-4">
          <label className="block text-xs font-medium text-gray-500 mb-1">Highlights / Tagline</label>
          <textarea value={lp.highlights} onChange={e => setLp(l => ({...l, highlights: e.target.value}))}
            rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
        </div>
      </div>

      {/* Add section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className="font-semibold text-gray-700 mb-3">Add Section</h2>
        <div className="flex flex-wrap gap-2">
          {SECTION_TYPES.map(t => (
            <button key={t} onClick={() => addSection(t)}
              className="flex items-center gap-1 text-sm border border-dashed border-indigo-300 text-indigo-600 px-3 py-1.5 rounded-lg hover:bg-indigo-50">
              <Plus size={14}/> {t.charAt(0).toUpperCase()+t.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Sections */}
      {sections.map((sec, idx) => (
        <SectionEditor key={sec.id} section={sec} idx={idx} total={sections.length}
          onMove={dir => moveSection(idx, dir)}
          onDelete={() => deleteSection(sec.id)}
          onUpdate={updates => updateSection(sec.id, updates)}/>
      ))}
    </div>
  )
}

function SectionEditor({ section, idx, total, onMove, onDelete, onUpdate }) {
  const [open, setOpen] = useState(true)
  const [content, setContent] = useState(section.content)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const save = async () => {
    setSaving(true)
    setSaved(false)
    try {
      const didSave = await onUpdate({ title: section.title, content })
      if (didSave) {
        setSaved(true)
        toast.success('Section saved')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100">
      <div className="flex items-center justify-between p-4 cursor-pointer" onClick={() => setOpen(o => !o)}>
        <div className="flex items-center gap-3">
          <span className="text-xs bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded font-medium">{section.section_type}</span>
          <input value={section.title} onClick={e => e.stopPropagation()}
            onChange={e => onUpdate({ title: e.target.value })}
            className="font-medium text-gray-800 bg-transparent border-b border-transparent hover:border-gray-300 focus:border-indigo-500 focus:outline-none text-sm"/>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={e => { e.stopPropagation(); onMove(-1) }} disabled={idx === 0} className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"><ChevronUp size={16}/></button>
          <button onClick={e => { e.stopPropagation(); onMove(1) }} disabled={idx === total-1} className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"><ChevronDown size={16}/></button>
          <button onClick={e => { e.stopPropagation(); onDelete() }} className="p-1 text-red-400 hover:text-red-600"><Trash2 size={16}/></button>
        </div>
      </div>
      {open && (
        <div className="px-4 pb-4 border-t border-gray-50">
          <SectionContentEditor type={section.section_type} content={content} onChange={setContent}/>
          <div className="mt-3 flex min-h-10 items-center gap-3">
            <button type="button" onClick={event => { event.preventDefault(); event.stopPropagation(); save() }} disabled={saving} className="relative z-10 inline-flex min-h-10 min-w-32 cursor-pointer items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-wait disabled:opacity-60">{saving ? 'Saving...' : 'Save Section'}</button>
            {saved && <span className="text-xs font-medium text-emerald-700" role="status">Changes saved</span>}
          </div>
        </div>
      )}
    </div>
  )
}

function SectionContentEditor({ type, content, onChange }) {
  const set = (k, v) => onChange({...content, [k]: v})

  if (type === 'about') return (
    <textarea value={content.text || ''} onChange={e => set('text', e.target.value)}
      rows={4} placeholder="About the event..." className="w-full mt-3 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
  )

  if (type === 'venue') return (
    <div className="mt-3 space-y-2">
      {[['address','Address'],['map_link','Map Link'],['details','Details']].map(([k,l]) => (
        <div key={k}>
          <label className="text-xs text-gray-500">{l}</label>
          <input value={content[k]||''} onChange={e => set(k, e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
        </div>
      ))}
    </div>
  )

  if (type === 'contact') return (
    <div className="mt-3 space-y-2">
      {[['email','Email'],['phone','Phone'],['website','Website']].map(([k,l]) => (
        <div key={k}>
          <label className="text-xs text-gray-500">{l}</label>
          <input value={content[k]||''} onChange={e => set(k, e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
        </div>
      ))}
    </div>
  )

  // List-based sections: schedule, speakers, sponsors, faq
  const items = content.items || []
  const fieldMap = {
    schedule: [['time','Time'],['title','Title'],['description','Description']],
    speakers: [['name','Name'],['role','Role'],['bio','Bio']],
    sponsors: [['name','Name'],['tier','Tier']],
    faq: [['question','Question'],['answer','Answer']],
  }
  const fields = fieldMap[type] || []

  const addItem = () => onChange({...content, items: [...items, Object.fromEntries(fields.map(([k]) => [k,'']))]})
  const removeItem = i => onChange({...content, items: items.filter((_,idx) => idx !== i)})
  const updateItem = (i, k, v) => {
    const newItems = items.map((item, idx) => idx === i ? {...item, [k]: v} : item)
    onChange({...content, items: newItems})
  }

  return (
    <div className="mt-3 space-y-3">
      {items.map((item, i) => (
        <div key={i} className="border border-gray-200 rounded-lg p-3 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs text-gray-400">Item {i+1}</span>
            <button onClick={() => removeItem(i)} className="text-red-400 hover:text-red-600"><Trash2 size={14}/></button>
          </div>
          {fields.map(([k, l]) => (
            <div key={k}>
              <label className="text-xs text-gray-500">{l}</label>
              <input value={item[k]||''} onChange={e => updateItem(i, k, e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
            </div>
          ))}
        </div>
      ))}
      <button onClick={addItem} className="flex items-center gap-1 text-sm text-indigo-600 hover:underline">
        <Plus size={14}/> Add Item
      </button>
    </div>
  )
}

function LandingPreview({ lp, sections, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 overflow-auto">
      <div className="bg-white min-h-screen max-w-4xl mx-auto">
        <div className="sticky top-0 bg-white border-b px-4 py-3 flex justify-between items-center z-10">
          <span className="font-medium text-gray-700">Preview</span>
          <button onClick={onClose} className="text-sm bg-gray-100 px-3 py-1.5 rounded-lg hover:bg-gray-200">Close Preview</button>
        </div>
        <div style={{ fontFamily: lp.font_family }}>
          <div style={{ backgroundColor: lp.primary_color }} className="text-white py-16 px-8 text-center">
            <h1 className="text-4xl font-bold mb-3">{lp.heading}</h1>
            {lp.highlights && <p className="text-lg opacity-90">{lp.highlights}</p>}
          </div>
          <div className="px-8 py-8 space-y-10">
            {sections.filter(s => s.is_visible).map(sec => (
              <div key={sec.id}>
                <h2 className="text-2xl font-bold mb-4" style={{ color: lp.primary_color }}>{sec.title}</h2>
                <SectionPreview section={sec}/>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function SectionPreview({ section }) {
  const { section_type: type, content } = section
  if (type === 'about') return <p className="text-gray-700 leading-relaxed">{content.text}</p>
  if (type === 'venue') return (
    <div className="space-y-1 text-gray-700">
      {content.address && <p><strong>Address:</strong> {content.address}</p>}
      {content.details && <p>{content.details}</p>}
      {content.map_link && <a href={content.map_link} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">View on Map</a>}
    </div>
  )
  if (type === 'contact') return (
    <div className="space-y-1 text-gray-700">
      {content.email && <p>Email: {content.email}</p>}
      {content.phone && <p>Phone: {content.phone}</p>}
      {content.website && <a href={content.website} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">{content.website}</a>}
    </div>
  )
  const items = content.items || []
  if (type === 'faq') return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={i} className="border border-gray-200 rounded-lg p-4">
          <p className="font-medium text-gray-800">{item.question}</p>
          <p className="text-gray-600 mt-1">{item.answer}</p>
        </div>
      ))}
    </div>
  )
  if (type === 'schedule') return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={i} className="flex gap-4 border-l-4 border-indigo-400 pl-4">
          <span className="text-sm font-medium text-indigo-600 w-20 shrink-0">{item.time}</span>
          <div><p className="font-medium">{item.title}</p><p className="text-sm text-gray-500">{item.description}</p></div>
        </div>
      ))}
    </div>
  )
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
      {items.map((item, i) => (
        <div key={i} className="border border-gray-200 rounded-lg p-4 text-center">
          <p className="font-medium">{item.name}</p>
          {item.role && <p className="text-sm text-gray-500">{item.role}</p>}
          {item.tier && <p className="text-sm text-gray-500">{item.tier}</p>}
          {item.bio && <p className="text-xs text-gray-400 mt-1">{item.bio}</p>}
        </div>
      ))}
    </div>
  )
}
