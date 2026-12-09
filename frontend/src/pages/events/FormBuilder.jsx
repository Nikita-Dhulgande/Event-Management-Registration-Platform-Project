import { useEffect, useState } from 'react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import Spinner from '../../components/Spinner'
import { Plus, Trash2, GripVertical, Edit2, Check, X } from 'lucide-react'

const FIELD_TYPES = ['text', 'textarea', 'email', 'phone', 'number', 'dropdown', 'radio', 'checkbox', 'date']
const HAS_OPTIONS = ['dropdown', 'radio', 'checkbox']

const DEFAULT_FIELDS = [
  { label: 'Full Name', field_type: 'text', is_required: true, options: [], order: 0, placeholder: 'Enter your full name' },
  { label: 'Email', field_type: 'email', is_required: true, options: [], order: 1, placeholder: 'Enter your email' },
  { label: 'Phone', field_type: 'phone', is_required: false, options: [], order: 2, placeholder: 'Enter your phone number' },
]

const emptyField = { label: '', field_type: 'text', is_required: false, options: [], placeholder: '' }

export default function FormBuilder({ eventId }) {
  const [fields, setFields] = useState([])
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState(null) // null | 'add' | 'edit'
  const [activeField, setActiveField] = useState(emptyField)
  const [editId, setEditId] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [optionInput, setOptionInput] = useState('')
  const [optionError, setOptionError] = useState('')

  const load = () => api.get(`/events/${eventId}/fields/`).then(r => setFields(r.data)).finally(() => setLoading(false))
  useEffect(() => { load() }, [eventId])

  const setAF = (k, v) => { setActiveField(f => ({...f, [k]: v})); setFieldErrors(e => ({...e, [k]: ''})) }

  const validate = () => {
    const e = {}
    if (!activeField.label.trim()) e.label = 'Label is required'
    else if (activeField.label.trim().length < 2) e.label = 'Label must be at least 2 characters'
    else {
      const duplicate = fields.some(f =>
        f.label.toLowerCase() === activeField.label.trim().toLowerCase() && f.id !== editId
      )
      if (duplicate) e.label = 'A field with this label already exists'
    }
    if (HAS_OPTIONS.includes(activeField.field_type) && activeField.options.length < 2)
      e.options = 'Add at least 2 options for this field type'
    return e
  }

  const addDefaultFields = async () => {
    const existing = fields.map(f => f.label.toLowerCase())
    const toAdd = DEFAULT_FIELDS.filter(f => !existing.includes(f.label.toLowerCase()))
    if (toAdd.length === 0) { toast.error('Default fields already added'); return }
    for (const f of toAdd) await api.post(`/events/${eventId}/fields/`, f)
    load()
    toast.success('Default fields added')
  }

  const openAdd = () => {
    setActiveField(emptyField)
    setEditId(null)
    setFieldErrors({})
    setOptionInput('')
    setOptionError('')
    setMode('add')
  }

  const openEdit = field => {
    setActiveField({ label: field.label, field_type: field.field_type,
      is_required: field.is_required, options: field.options || [], placeholder: field.placeholder || '' })
    setEditId(field.id)
    setFieldErrors({})
    setOptionInput('')
    setOptionError('')
    setMode('edit')
  }

  const saveField = async () => {
    const errs = validate()
    if (Object.keys(errs).length) { setFieldErrors(errs); return }
    try {
      if (mode === 'edit') {
        await api.patch(`/events/${eventId}/fields/${editId}/`, { ...activeField, label: activeField.label.trim() })
        toast.success('Field updated')
      } else {
        await api.post(`/events/${eventId}/fields/`, { ...activeField, label: activeField.label.trim(), order: fields.length })
        toast.success('Field added')
      }
      setMode(null); setEditId(null); setActiveField(emptyField); setFieldErrors({})
      load()
    } catch { toast.error('Failed to save field') }
  }

  const deleteField = async id => {
    if (!window.confirm('Delete this field?')) return
    await api.delete(`/events/${eventId}/fields/${id}/`)
    setFields(f => f.filter(x => x.id !== id))
    toast.success('Field deleted')
  }

  const toggleRequired = async field => {
    await api.patch(`/events/${eventId}/fields/${field.id}/`, { is_required: !field.is_required })
    setFields(fs => fs.map(f => f.id === field.id ? {...f, is_required: !f.is_required} : f))
  }

  const addOption = () => {
    if (!optionInput.trim()) { setOptionError('Option cannot be empty'); return }
    if (activeField.options.includes(optionInput.trim())) { setOptionError('Option already exists'); return }
    setOptionError('')
    setAF('options', [...activeField.options, optionInput.trim()])
    setOptionInput('')
    setFieldErrors(e => ({...e, options: ''}))
  }

  const cls = key => `w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${fieldErrors[key] ? 'border-red-400 bg-red-50' : 'border-gray-300'}`

  if (loading) return <Spinner/>

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="font-semibold text-gray-700">Registration Form Fields</h2>
        <div className="flex gap-2">
          {fields.length === 0 && (
            <button onClick={addDefaultFields} className="text-sm border border-gray-300 px-3 py-1.5 rounded-lg hover:bg-gray-50 text-gray-600">
              Add Default Fields
            </button>
          )}
          <button onClick={openAdd}
            className="flex items-center gap-1 text-sm bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700">
            <Plus size={14}/> Add Field
          </button>
        </div>
      </div>

      {fields.length === 0 && !mode && (
        <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-300">
          <p className="text-gray-400 text-sm">No form fields yet. Add fields to collect participant info.</p>
        </div>
      )}

      {fields.map(field => (
        <div key={field.id} className={`bg-white rounded-xl shadow-sm border p-4 flex items-center gap-4 ${editId === field.id && mode === 'edit' ? 'border-indigo-300' : 'border-gray-100'}`}>
          <GripVertical size={16} className="text-gray-300 shrink-0"/>
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-gray-800 text-sm">{field.label}</span>
              <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded">{field.field_type}</span>
              {field.is_required && <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded">Required</span>}
            </div>
            {field.placeholder && <p className="text-xs text-gray-400 mt-0.5">Placeholder: {field.placeholder}</p>}
            {field.options?.length > 0 && <p className="text-xs text-gray-400 mt-0.5">Options: {field.options.join(', ')}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={() => toggleRequired(field)}
              className={`text-xs px-2 py-1 rounded border ${field.is_required ? 'border-red-200 text-red-600 hover:bg-red-50' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
              {field.is_required ? 'Optional' : 'Required'}
            </button>
            <button onClick={() => openEdit(field)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg">
              <Edit2 size={15}/>
            </button>
            <button onClick={() => deleteField(field.id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg">
              <Trash2 size={15}/>
            </button>
          </div>
        </div>
      ))}

      {/* Add / Edit form panel */}
      {mode && (
        <div className="bg-white rounded-xl shadow-sm border border-indigo-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-gray-700">{mode === 'edit' ? 'Edit Field' : 'New Field'}</h3>
            <button onClick={() => { setMode(null); setEditId(null); setFieldErrors({}) }}
              className="text-gray-400 hover:text-gray-600"><X size={18}/></button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Label <span className="text-red-500">*</span></label>
              <input value={activeField.label} onChange={e => setAF('label', e.target.value)}
                className={cls('label')} placeholder="e.g. College Name"/>
              {fieldErrors.label && <p className="text-xs text-red-500 mt-1">{fieldErrors.label}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Field Type</label>
              <select value={activeField.field_type}
                onChange={e => { setAF('field_type', e.target.value); setAF('options', []) }}
                className={cls('field_type')}>
                {FIELD_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Placeholder <span className="text-gray-400">(optional)</span></label>
            <input value={activeField.placeholder} onChange={e => setAF('placeholder', e.target.value)}
              className={cls('placeholder')} placeholder="Hint text shown inside the field"/>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={activeField.is_required}
              onChange={e => setAF('is_required', e.target.checked)}
              className="rounded border-gray-300 text-indigo-600"/>
            <span className="text-sm text-gray-700">Required field</span>
          </label>

          {HAS_OPTIONS.includes(activeField.field_type) && (
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Options <span className="text-red-500">*</span> <span className="text-gray-400">(min 2)</span>
              </label>
              <div className="flex gap-2 mb-2">
                <input value={optionInput} onChange={e => { setOptionInput(e.target.value); setOptionError('') }}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addOption())}
                  placeholder="Type option and press Enter"
                  className={`flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${optionError ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}/>
                <button type="button" onClick={addOption} className="text-sm bg-gray-100 px-3 py-2 rounded-lg hover:bg-gray-200">Add</button>
              </div>
              {optionError && <p className="text-xs text-red-500 mb-1">{optionError}</p>}
              {fieldErrors.options && <p className="text-xs text-red-500 mb-1">{fieldErrors.options}</p>}
              <div className="flex flex-wrap gap-2">
                {activeField.options.map((opt, i) => (
                  <span key={i} className="flex items-center gap-1 bg-indigo-50 text-indigo-700 text-xs px-2 py-1 rounded">
                    {opt}
                    <button type="button" onClick={() => setAF('options', activeField.options.filter((_,j) => j !== i))}
                      className="hover:text-red-500 font-bold ml-1">×</button>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button onClick={() => { setMode(null); setEditId(null); setFieldErrors({}) }}
              className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">
              Cancel
            </button>
            <button onClick={saveField}
              className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm hover:bg-indigo-700 flex items-center justify-center gap-1">
              <Check size={15}/> {mode === 'edit' ? 'Update Field' : 'Add Field'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
