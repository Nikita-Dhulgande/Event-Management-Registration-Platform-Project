import { useEffect, useState } from 'react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import Spinner from '../../components/Spinner'
import { Plus, Trash2, Edit2 } from 'lucide-react'

const empty = { name: '', description: '', quantity: 0, registration_start: '', registration_end: '' }

export default function TicketManager({ eventId }) {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [editId, setEditId] = useState(null)

  const load = () => api.get(`/events/${eventId}/tickets/`).then(r => setTickets(r.data)).finally(() => setLoading(false))
  useEffect(() => { load() }, [eventId])

  const setF = (k, v) => { setForm(f => ({...f, [k]: v})); setErrors(e => ({...e, [k]: ''})) }

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Category name is required'
    else if (form.name.trim().length < 2) e.name = 'Name must be at least 2 characters'
    if (form.quantity < 0) e.quantity = 'Quantity cannot be negative'
    if (form.registration_start && form.registration_end &&
        form.registration_end <= form.registration_start)
      e.registration_end = 'Close date must be after open date'
    return e
  }

  const save = async () => {
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    const payload = { ...form, quantity: Number(form.quantity) }
    if (!payload.registration_start) delete payload.registration_start
    if (!payload.registration_end) delete payload.registration_end
    try {
      if (editId) {
        await api.patch(`/events/${eventId}/tickets/${editId}/`, payload)
        toast.success('Updated')
      } else {
        await api.post(`/events/${eventId}/tickets/`, payload)
        toast.success('Ticket category added')
      }
      setAdding(false); setEditId(null); setForm(empty); setErrors({}); load()
    } catch { toast.error('Failed to save') }
  }

  const del = async id => {
    if (!window.confirm('Delete this ticket category?')) return
    await api.delete(`/events/${eventId}/tickets/${id}/`)
    setTickets(t => t.filter(x => x.id !== id))
    toast.success('Deleted')
  }

  const startEdit = t => {
    setForm({ name: t.name, description: t.description || '', quantity: t.quantity,
      registration_start: t.registration_start?.slice(0,16) || '',
      registration_end: t.registration_end?.slice(0,16) || '' })
    setErrors({})
    setEditId(t.id); setAdding(true)
  }

  const cls = key => `w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors[key] ? 'border-red-400 bg-red-50' : 'border-gray-300'}`

  if (loading) return <Spinner/>

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="font-semibold text-gray-700">Ticket Categories</h2>
        <button onClick={() => { setAdding(true); setEditId(null); setForm(empty); setErrors({}) }}
          className="flex items-center gap-1 text-sm bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700">
          <Plus size={14}/> Add Category
        </button>
      </div>

      {tickets.length === 0 && !adding && (
        <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-300">
          <p className="text-gray-400 text-sm">No ticket categories. Add one to control registrations.</p>
        </div>
      )}

      {tickets.map(t => (
        <div key={t.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-medium text-gray-800">{t.name}</h3>
              {t.description && <p className="text-sm text-gray-500 mt-0.5">{t.description}</p>}
              <div className="flex gap-4 mt-2 text-sm text-gray-500">
                <span>{t.registered_count} registered</span>
                <span>{t.quantity === 0 ? 'Unlimited' : `${t.remaining} / ${t.quantity} remaining`}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => startEdit(t)} className="text-gray-400 hover:text-indigo-600"><Edit2 size={16}/></button>
              <button onClick={() => del(t.id)} className="text-gray-400 hover:text-red-500"><Trash2 size={16}/></button>
            </div>
          </div>
        </div>
      ))}

      {adding && (
        <div className="bg-white rounded-xl shadow-sm border border-indigo-200 p-5 space-y-4">
          <h3 className="font-medium text-gray-700">{editId ? 'Edit' : 'New'} Ticket Category</h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Name <span className="text-red-500">*</span></label>
              <input value={form.name} onChange={e => setF('name', e.target.value)}
                placeholder="e.g. General, Student, VIP" className={cls('name')}/>
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Quantity <span className="text-gray-400">(0 = unlimited)</span></label>
              <input type="number" min="0" value={form.quantity} onChange={e => setF('quantity', e.target.value)} className={cls('quantity')}/>
              {errors.quantity && <p className="text-xs text-red-500 mt-1">{errors.quantity}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Description</label>
            <input value={form.description} onChange={e => setF('description', e.target.value)}
              placeholder="Optional description" className={cls('description')}/>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Registration Opens</label>
              <input type="datetime-local" value={form.registration_start}
                onChange={e => setF('registration_start', e.target.value)} className={cls('registration_start')}/>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Registration Closes</label>
              <input type="datetime-local" value={form.registration_end}
                onChange={e => setF('registration_end', e.target.value)} className={cls('registration_end')}/>
              {errors.registration_end && <p className="text-xs text-red-500 mt-1">{errors.registration_end}</p>}
            </div>
          </div>

          <div className="flex gap-2">
            <button onClick={() => { setAdding(false); setEditId(null); setErrors({}) }}
              className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
            <button onClick={save}
              className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm hover:bg-indigo-700">{editId ? 'Update' : 'Add'}</button>
          </div>
        </div>
      )}
    </div>
  )
}
