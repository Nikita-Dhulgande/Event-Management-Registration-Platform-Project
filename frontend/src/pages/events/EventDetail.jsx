import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import Spinner from '../../components/Spinner'
import LandingBuilder from './LandingBuilder'
import FormBuilder from './FormBuilder'
import TicketManager from './TicketManager'
import Participants from './Participants'
import { Globe, EyeOff, XCircle, Trash2, ExternalLink, ArrowLeft } from 'lucide-react'

const TABS = ['Overview', 'Landing Page', 'Form Builder', 'Tickets', 'Participants']
const CATEGORIES = ['conference', 'workshop', 'seminar', 'hackathon', 'meetup', 'webinar', 'other']

const STATUS_STYLES = {
  published: 'bg-green-100 text-green-700 border border-green-200',
  draft: 'bg-yellow-100 text-yellow-700 border border-yellow-200',
  closed: 'bg-red-100 text-red-700 border border-red-200',
}

export default function EventDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [tab, setTab] = useState('Overview')
  const [loading, setLoading] = useState(true)
  const [publishLoading, setPublishLoading] = useState(false)

  const load = () => {
    setLoading(true)
    api.get(`/events/${id}/`).then(r => setEvent(r.data)).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [id])

  const publish = async action => {
    setPublishLoading(true)
    try {
      const { data } = await api.post(`/events/${id}/publish/`, { action })
      setEvent(e => ({...e, status: data.status}))
      const msgs = { published: 'Event published! 🎉', draft: 'Event unpublished', closed: 'Registrations closed' }
      toast.success(msgs[data.status] || `Event ${data.status}`)
    } catch { toast.error('Action failed') }
    finally { setPublishLoading(false) }
  }

  const deleteEvent = async () => {
    if (!window.confirm(`Delete "${event.name}"? This cannot be undone.`)) return
    try {
      await api.delete(`/events/${id}/`)
      toast.success('Event deleted')
      navigate('/events')
    } catch { toast.error('Failed to delete event') }
  }

  if (loading) return <Spinner/>
  if (!event) return (
    <div className="text-center py-20">
      <p className="text-gray-500 mb-4">Event not found</p>
      <Link to="/events" className="text-indigo-600 hover:underline">← Back to Events</Link>
    </div>
  )

  return (
    <div className="page-shell page-shell-wide">
      {/* Breadcrumb */}
      <Link to="/events" className="flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 mb-4 w-fit">
        <ArrowLeft size={14}/> My Events
      </Link>

      {/* Header */}
      <div className="surface-card mb-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-1 flex-wrap">
            <h1 className="truncate text-2xl font-bold tracking-[-.04em] text-slate-900">{event.name}</h1>
            <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${STATUS_STYLES[event.status]}`}>
              {event.status.charAt(0).toUpperCase() + event.status.slice(1)}
            </span>
          </div>
          <p className="text-sm text-gray-500">
            {event.date} · {event.start_time} – {event.end_time} · {event.mode}
            {event.venue && ` · ${event.venue}`}
          </p>
        </div>

        <div className="flex gap-2 flex-wrap shrink-0">
          {event.status === 'published' && (
            <a href={`/event/${event.slug}`} target="_blank" rel="noreferrer"
              className="flex items-center gap-1.5 text-sm border border-indigo-200 text-indigo-600 px-3 py-1.5 rounded-lg hover:bg-indigo-50 font-medium">
              <ExternalLink size={14}/> Public Page
            </a>
          )}
          {event.status === 'draft' && (
            <button onClick={() => publish('publish')} disabled={publishLoading}
              className="flex items-center gap-1.5 text-sm bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700 font-medium disabled:opacity-60">
              <Globe size={14}/> Publish
            </button>
          )}
          {event.status === 'published' && (
            <button onClick={() => publish('unpublish')} disabled={publishLoading}
              className="flex items-center gap-1.5 text-sm bg-yellow-500 text-white px-3 py-1.5 rounded-lg hover:bg-yellow-600 font-medium disabled:opacity-60">
              <EyeOff size={14}/> Unpublish
            </button>
          )}
          {event.status !== 'closed' && (
            <button onClick={() => publish('close')} disabled={publishLoading}
              className="flex items-center gap-1.5 text-sm bg-orange-500 text-white px-3 py-1.5 rounded-lg hover:bg-orange-600 font-medium disabled:opacity-60">
              <XCircle size={14}/> Close
            </button>
          )}
          <button onClick={deleteEvent}
            className="flex items-center gap-1.5 text-sm border border-red-200 text-red-500 px-3 py-1.5 rounded-lg hover:bg-red-50 font-medium">
            <Trash2 size={14}/> Delete
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors ${
              tab === t
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'Overview' && <EventOverview event={event} onRefresh={load}/>}
      {tab === 'Landing Page' && <LandingBuilder eventId={id}/>}
      {tab === 'Form Builder' && <FormBuilder eventId={id}/>}
      {tab === 'Tickets' && <TicketManager eventId={id}/>}
      {tab === 'Participants' && <Participants eventId={id}/>}
    </div>
  )
}

function EventOverview({ event, onRefresh }) {
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    name: event.name, description: event.description, category: event.category,
    date: event.date, start_time: event.start_time, end_time: event.end_time,
    mode: event.mode, venue: event.venue || '', organizer_name: event.organizer_name,
    contact_email: event.contact_email, contact_phone: event.contact_phone || '',
    max_registrations: event.max_registrations || 0,
    registration_start: event.registration_start ? event.registration_start.slice(0, 16) : '',
    registration_end: event.registration_end ? event.registration_end.slice(0, 16) : '',
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const set = (k, v) => { setForm(f => ({...f, [k]: v})); setErrors(e => ({...e, [k]: ''})) }

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Name is required'
    if (!form.date) e.date = 'Date is required'
    if (!form.start_time) e.start_time = 'Start time is required'
    if (!form.end_time) e.end_time = 'End time is required'
    if (form.start_time && form.end_time && form.end_time <= form.start_time) e.end_time = 'Must be after start time'
    if (!form.contact_email.trim()) e.contact_email = 'Contact email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contact_email)) e.contact_email = 'Invalid email'
    if (form.registration_start && form.registration_end && form.registration_end <= form.registration_start)
      e.registration_end = 'Must be after open date'
    return e
  }

  const save = async () => {
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      const payload = { ...form }
      if (!payload.registration_start) delete payload.registration_start
      if (!payload.registration_end) delete payload.registration_end
      await api.patch(`/events/${event.id}/`, payload)
      toast.success('Event updated successfully')
      setEditing(false)
      onRefresh()
    } catch (err) {
      const d = err.response?.data
      if (d && typeof d === 'object') {
        const mapped = {}
        Object.entries(d).forEach(([k, v]) => { mapped[k] = Array.isArray(v) ? v[0] : v })
        setErrors(mapped)
      } else {
        toast.error('Failed to save')
      }
    } finally { setLoading(false) }
  }

  const cls = key => `w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors[key] ? 'border-red-400 bg-red-50' : 'border-gray-300'}`

  const renderField = ({ label, k, type = 'text', readVal }) => (
    <div>
      <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">{label}</label>
      {editing
        ? <input type={type} value={form[k]} onChange={e => set(k, e.target.value)} className={cls(k)}/>
        : <p className="text-sm text-gray-800 py-1">{readVal || event[k] || '—'}</p>
      }
      {errors[k] && <p className="text-xs text-red-500 mt-0.5">{errors[k]}</p>}
    </div>
  )

  return (
    <div className="space-y-5">
      {/* Event Details Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex justify-between items-center mb-5">
          <h2 className="font-bold text-gray-800">Event Details</h2>
          {!editing
            ? <button onClick={() => setEditing(true)}
                className="text-sm text-indigo-600 border border-indigo-200 px-3 py-1.5 rounded-lg hover:bg-indigo-50 font-medium">
                Edit Details
              </button>
            : <div className="flex gap-2">
                <button onClick={() => { setEditing(false); setErrors({}) }}
                  className="text-sm text-gray-500 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50">
                  Cancel
                </button>
                <button onClick={save} disabled={loading}
                  className="text-sm bg-indigo-600 text-white px-4 py-1.5 rounded-lg hover:bg-indigo-700 disabled:opacity-60 font-medium">
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
          }
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {renderField({ label: 'Event Name', k: 'name' })}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">Category</label>
            {editing
              ? <select value={form.category} onChange={e => set('category', e.target.value)} className={cls('category')}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>)}
                </select>
              : <p className="text-sm text-gray-800 py-1 capitalize">{event.category}</p>
            }
          </div>
          {renderField({ label: 'Date', k: 'date', type: 'date' })}
          {renderField({ label: 'Start Time', k: 'start_time', type: 'time' })}
          {renderField({ label: 'End Time', k: 'end_time', type: 'time' })}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">Mode</label>
            {editing
              ? <select value={form.mode} onChange={e => set('mode', e.target.value)} className={cls('mode')}>
                  <option value="offline">Offline</option>
                  <option value="online">Online</option>
                </select>
              : <p className="text-sm text-gray-800 py-1 capitalize">{event.mode}</p>
            }
          </div>
          {renderField({ label: 'Venue / Location', k: 'venue' })}
          {renderField({ label: 'Organizer Name', k: 'organizer_name' })}
          {renderField({ label: 'Contact Email', k: 'contact_email', type: 'email' })}
          {renderField({ label: 'Contact Phone', k: 'contact_phone' })}
        </div>

        {editing && (
          <div className="mt-5">
            <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">Description</label>
            <textarea value={form.description} onChange={e => set('description', e.target.value)}
              rows={4} className={cls('description')}/>
            {errors.description && <p className="text-xs text-red-500 mt-0.5">{errors.description}</p>}
          </div>
        )}

        {!editing && event.description && (
          <div className="mt-5 pt-5 border-t border-gray-100">
            <label className="block text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Description</label>
            <p className="text-sm text-gray-700 leading-relaxed">{event.description}</p>
          </div>
        )}

        {event.banner && (
          <div className="mt-5 pt-5 border-t border-gray-100">
            <label className="block text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Banner</label>
            <img src={event.banner} className="rounded-xl max-h-52 object-cover w-full" alt="banner"/>
          </div>
        )}
      </div>

      {/* Registration Settings Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className="font-bold text-gray-800 mb-5">Registration Settings</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">
              Max Registrations <span className="text-gray-400 normal-case">(0 = unlimited)</span>
            </label>
            {editing
              ? <input type="number" min="0" value={form.max_registrations}
                  onChange={e => set('max_registrations', e.target.value)} className={cls('max_registrations')}/>
              : <p className="text-sm text-gray-800 py-1">
                  {event.max_registrations === 0 ? 'Unlimited' : event.max_registrations}
                </p>
            }
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">Registration Opens</label>
            {editing
              ? <input type="datetime-local" value={form.registration_start}
                  onChange={e => set('registration_start', e.target.value)} className={cls('registration_start')}/>
              : <p className="text-sm text-gray-800 py-1">
                  {event.registration_start ? new Date(event.registration_start).toLocaleString() : '—'}
                </p>
            }
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">Registration Closes</label>
            {editing
              ? <input type="datetime-local" value={form.registration_end}
                  onChange={e => set('registration_end', e.target.value)} className={cls('registration_end')}/>
              : <p className="text-sm text-gray-800 py-1">
                  {event.registration_end ? new Date(event.registration_end).toLocaleString() : '—'}
                </p>
            }
            {errors.registration_end && <p className="text-xs text-red-500 mt-0.5">{errors.registration_end}</p>}
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Registrations', value: event.total_registrations, color: 'text-indigo-600' },
          { label: 'Ticket Categories', value: event.ticket_categories?.length || 0, color: 'text-green-600' },
          { label: 'Form Fields', value: event.form_fields?.length || 0, color: 'text-purple-600' },
          { label: 'Landing Sections', value: event.landing_page?.sections?.length || 0, color: 'text-orange-600' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-100 p-4 text-center shadow-sm">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
