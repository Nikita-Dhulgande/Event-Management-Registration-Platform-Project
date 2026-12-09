import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import { ArrowLeft, Check } from 'lucide-react'

const CATEGORIES = ['conference', 'workshop', 'seminar', 'hackathon', 'meetup', 'webinar', 'other']

export default function CreateEvent() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '', description: '', category: 'conference', date: '', start_time: '',
    end_time: '', mode: 'offline', venue: '', organizer_name: '', contact_email: '',
    contact_phone: '', max_registrations: 0, registration_start: '', registration_end: '',
  })
  const [banner, setBanner] = useState(null)
  const [logo, setLogo] = useState(null)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const set = (k, v) => { setForm(f => ({...f, [k]: v})); setErrors(e => ({...e, [k]: ''})) }

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Event name is required'
    else if (form.name.trim().length < 3) e.name = 'Name must be at least 3 characters'

    if (!form.description.trim()) e.description = 'Description is required'
    else if (form.description.trim().length < 10) e.description = 'Description must be at least 10 characters'

    if (!form.date) e.date = 'Event date is required'
    else if (new Date(form.date) < new Date(new Date().toDateString())) e.date = 'Date cannot be in the past'

    if (!form.start_time) e.start_time = 'Start time is required'
    if (!form.end_time) e.end_time = 'End time is required'
    if (form.start_time && form.end_time && form.end_time <= form.start_time)
      e.end_time = 'End time must be after start time'

    if (form.mode === 'offline' && !form.venue.trim()) e.venue = 'Venue is required for offline events'

    if (!form.organizer_name.trim()) e.organizer_name = 'Organizer name is required'

    if (!form.contact_email.trim()) e.contact_email = 'Contact email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contact_email)) e.contact_email = 'Enter a valid email'

    if (form.contact_phone && !/^\+?[\d\s\-()\[\]]{7,15}$/.test(form.contact_phone))
      e.contact_phone = 'Enter a valid phone number'

    if (form.max_registrations < 0) e.max_registrations = 'Cannot be negative'

    if (form.registration_start && form.registration_end &&
        form.registration_end <= form.registration_start)
      e.registration_end = 'Close date must be after open date'

    return e
  }

  const handleFile = (setter, errorKey) => e => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setErrors(er => ({...er, [errorKey]: 'Only image files allowed'})); return }
    if (file.size > 5 * 1024 * 1024) { setErrors(er => ({...er, [errorKey]: 'File must be under 5MB'})); return }
    setErrors(er => ({...er, [errorKey]: ''}))
    setter(file)
  }

  const submit = async e => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); toast.error('Please fix the errors below'); return }
    setLoading(true)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => { if (v !== '') fd.append(k, v) })
      if (banner) fd.append('banner', banner)
      if (logo) fd.append('logo', logo)
      const { data } = await api.post('/events/', fd)
      toast.success('Event created!')
      navigate(`/events/${data.id}`)
    } catch (err) {
      const d = err.response?.data
      if (d && typeof d === 'object') {
        const mapped = {}
        Object.entries(d).forEach(([k, v]) => { mapped[k] = Array.isArray(v) ? v[0] : v })
        setErrors(mapped)
        toast.error('Please fix the errors below')
      } else {
        toast.error('Failed to create event')
      }
    } finally {
      setLoading(false)
    }
  }

  const cls = key => `w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm ${errors[key] ? 'border-red-400 bg-red-50' : 'border-gray-300'}`
  const err = key => errors[key] && <p className="text-xs text-red-500 mt-1">{errors[key]}</p>

  return (
    <div className="page-shell page-shell-create">
      <button type="button" onClick={() => navigate('/events')} className="mb-5 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-indigo-700"><ArrowLeft size={15}/> Back to events</button>
      <div className="mb-6 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div><p className="page-eyebrow">EVENT SETUP · STEP 1 OF 3</p><h1 className="page-heading">Create your event</h1><p className="page-description">Start with the essentials. You can build your page and registration form next.</p></div>
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500"><span className="grid h-7 w-7 place-items-center rounded-full bg-indigo-600 text-white"><Check size={14}/></span><span>Details</span><span className="h-px w-6 bg-slate-200"/><span className="grid h-7 w-7 place-items-center rounded-full bg-slate-100 text-slate-400">2</span><span>Build page</span><span className="hidden h-px w-6 bg-slate-200 sm:block"/><span className="hidden h-7 w-7 place-items-center rounded-full bg-slate-100 text-slate-400 sm:grid">3</span><span className="hidden sm:inline">Publish</span></div>
      </div>
      <form onSubmit={submit} noValidate className="space-y-5">

        {/* Basic Details */}
        <div className="surface-card space-y-5 p-5 sm:p-7">
          <div><h2 className="font-bold tracking-tight text-slate-900">The basics</h2><p className="mt-1 text-xs text-slate-500">Give your event a name and tell guests what it’s about.</p></div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Event Name <span className="text-red-500">*</span></label>
            <input value={form.name} onChange={e => set('name', e.target.value)} className={cls('name') + ' !rounded-xl !px-3.5 !py-3'} placeholder="e.g. Northstar Product Summit" maxLength={255}/>
            {err('name')}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description <span className="text-red-500">*</span></label>
            <textarea value={form.description} onChange={e => set('description', e.target.value)}
              rows={4} className={cls('description') + ' !rounded-xl !px-3.5 !py-3'} placeholder="What will guests learn, experience or take away?" maxLength={5000}/>
            {err('description')}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select value={form.category} onChange={e => set('category', e.target.value)} className={cls('category')}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mode</label>
              <select value={form.mode} onChange={e => set('mode', e.target.value)} className={cls('mode')}>
                <option value="offline">Offline</option>
                <option value="online">Online</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date <span className="text-red-500">*</span></label>
              <input type="date" value={form.date} onChange={e => set('date', e.target.value)} className={cls('date')}/>
              {err('date')}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Time <span className="text-red-500">*</span></label>
              <input type="time" value={form.start_time} onChange={e => set('start_time', e.target.value)} className={cls('start_time')}/>
              {err('start_time')}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Time <span className="text-red-500">*</span></label>
              <input type="time" value={form.end_time} onChange={e => set('end_time', e.target.value)} className={cls('end_time')}/>
              {err('end_time')}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Venue / Location {form.mode === 'offline' && <span className="text-red-500">*</span>}
            </label>
            <input value={form.venue} onChange={e => set('venue', e.target.value)}
              className={cls('venue')} placeholder={form.mode === 'online' ? 'e.g. Zoom link or platform' : 'e.g. City Hall, Mumbai'}/>
            {err('venue')}
          </div>
        </div>

        {/* Organizer */}
        <div className="surface-card space-y-5 p-5 sm:p-7">
          <div><h2 className="font-bold tracking-tight text-slate-900">Organizer & contact</h2><p className="mt-1 text-xs text-slate-500">Choose the contact details attendees should see.</p></div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Organizer Name <span className="text-red-500">*</span></label>
            <input value={form.organizer_name} onChange={e => set('organizer_name', e.target.value)}
              className={cls('organizer_name')} placeholder="Your name or organization"/>
            {err('organizer_name')}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact Email <span className="text-red-500">*</span></label>
              <input type="email" value={form.contact_email} onChange={e => set('contact_email', e.target.value)}
                className={cls('contact_email')} placeholder="contact@example.com"/>
              {err('contact_email')}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact Phone</label>
              <input type="tel" value={form.contact_phone} onChange={e => set('contact_phone', e.target.value)}
                className={cls('contact_phone')} placeholder="+91 9876543210"/>
              {err('contact_phone')}
            </div>
          </div>
        </div>

        {/* Registration Settings */}
        <div className="surface-card space-y-5 p-5 sm:p-7">
          <div><h2 className="font-bold tracking-tight text-slate-900">Registration window</h2><p className="mt-1 text-xs text-slate-500">Set an overall limit and when registration should open or close.</p></div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Maximum attendees <span className="font-normal text-slate-400">(0 = unlimited)</span></label>
              <input type="number" min="0" value={form.max_registrations}
                onChange={e => set('max_registrations', e.target.value)} className={cls('max_registrations')}/>
              {err('max_registrations')}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Registration Opens</label>
              <input type="datetime-local" value={form.registration_start}
                onChange={e => set('registration_start', e.target.value)} className={cls('registration_start')}/>
              {err('registration_start')}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Registration Closes</label>
              <input type="datetime-local" value={form.registration_end}
                onChange={e => set('registration_end', e.target.value)} className={cls('registration_end')}/>
              {err('registration_end')}
            </div>
          </div>
        </div>

        {/* Media */}
        <div className="surface-card space-y-5 p-5 sm:p-7">
          <div><h2 className="font-bold tracking-tight text-slate-900">Event imagery</h2><p className="mt-1 text-xs text-slate-500">Add a banner and logo to give your public page a distinctive look. Images up to 5 MB.</p></div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Event Banner</label>
              <input type="file" accept="image/*" onChange={handleFile(setBanner, 'banner')}
                className="w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-indigo-50 file:text-indigo-700"/>
              {errors.banner && <p className="text-xs text-red-500 mt-1">{errors.banner}</p>}
              {banner && <p className="text-xs text-green-600 mt-1">✓ {banner.name}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Event Logo</label>
              <input type="file" accept="image/*" onChange={handleFile(setLogo, 'logo')}
                className="w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-indigo-50 file:text-indigo-700"/>
              {errors.logo && <p className="text-xs text-red-500 mt-1">{errors.logo}</p>}
              {logo && <p className="text-xs text-green-600 mt-1">✓ {logo.name}</p>}
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={() => navigate('/events')}
            className="flex-1 rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            Cancel
          </button>
          <button type="submit" disabled={loading}
            className="btn-lift flex-1 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/15 hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">
            {loading ? 'Creating event…' : 'Create event & continue'}
          </button>
        </div>
      </form>
    </div>
  )
}
