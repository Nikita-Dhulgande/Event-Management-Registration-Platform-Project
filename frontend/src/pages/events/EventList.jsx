import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import Spinner from '../../components/Spinner'
import { ArrowUpRight, CalendarDays, Eye, Plus, Search, UsersRound } from 'lucide-react'

const STATUS_STYLES = {
  published: 'bg-emerald-50 text-emerald-700 ring-emerald-600/10',
  draft: 'bg-amber-50 text-amber-700 ring-amber-600/10',
  closed: 'bg-slate-100 text-slate-600 ring-slate-500/10',
}
const prettyDate = value => value ? new Date(`${value}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Date to be announced'

export default function EventList() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/events/').then(r => setEvents(r.data)).catch(() => setError('Your events could not be loaded. Please try again.')).finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => events.filter(event =>
    (status === 'all' || event.status === status) && event.name.toLowerCase().includes(query.trim().toLowerCase())
  ), [events, query, status])
  const counts = { all: events.length, published: events.filter(e => e.status === 'published').length, draft: events.filter(e => e.status === 'draft').length, closed: events.filter(e => e.status === 'closed').length }

  if (loading) return <Spinner/>
  return (
    <div className="page-shell">
      <div className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div><p className="page-eyebrow">YOUR WORKSPACE</p><h1 className="page-heading">Events</h1><p className="page-description">Create, publish and manage everything you host.</p></div>
        <Link to="/events/new" className="btn-lift inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/15 hover:bg-indigo-700"><Plus size={17}/> Create event</Link>
      </div>

      {error ? <div className="surface-card p-8 text-center text-sm text-rose-600">{error}</div> : events.length === 0 ? (
        <div className="surface-card flex min-h-[380px] flex-col items-center justify-center border-dashed px-6 py-12 text-center">
          <span className="mb-4 grid h-16 w-16 place-items-center rounded-[22px] bg-indigo-50 text-indigo-600"><CalendarDays size={27}/></span>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">Your event calendar starts here</h2>
          <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">Create your first event, shape its landing page and open registration when you’re ready.</p>
          <Link to="/events/new" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"><Plus size={16}/> Create your first event</Link>
        </div>
      ) : <>
        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[['All events', counts.all], ['Published', counts.published], ['Drafts', counts.draft], ['Closed', counts.closed]].map(([label, value]) => <div key={label} className="surface-card px-4 py-3.5 sm:px-5"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-1 text-xl font-bold tracking-tight text-slate-900">{value}</p></div>)}
        </div>
        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search events by name" aria-label="Search events" className="w-full rounded-xl border px-10 py-3 text-sm shadow-sm"/></label>
          <select value={status} onChange={e => setStatus(e.target.value)} aria-label="Filter events by status" className="rounded-xl border px-3.5 py-3 text-sm shadow-sm sm:w-48"><option value="all">All statuses</option><option value="published">Published</option><option value="draft">Draft</option><option value="closed">Closed</option></select>
        </div>
        {filtered.length ? <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map(event => <article key={event.id} className="group surface-card overflow-hidden transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/[.06]">
            <div className="relative h-44 overflow-hidden bg-gradient-to-br from-indigo-100 via-violet-100 to-slate-100">
              {event.banner ? <img src={event.banner} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.035]" alt={`${event.name} banner`}/> : <div className="subtle-grid absolute inset-0 opacity-30"/>}
              {!event.banner && <span className="absolute inset-0 grid place-items-center"><CalendarDays size={38} className="text-indigo-300"/></span>}
              <span className={`absolute left-4 top-4 rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ring-1 ring-inset backdrop-blur ${STATUS_STYLES[event.status] || STATUS_STYLES.closed}`}>{event.status}</span>
              <span className="absolute bottom-4 left-4 rounded-lg bg-white/90 px-2.5 py-1.5 text-xs font-semibold capitalize text-slate-700 shadow-sm backdrop-blur">{event.category}</span>
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="truncate text-base font-bold tracking-tight text-slate-900">{event.name}</h2><p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500"><CalendarDays size={13}/>{prettyDate(event.date)}</p></div><ArrowUpRight size={17} className="mt-0.5 shrink-0 text-slate-300 transition group-hover:text-indigo-600"/></div>
              <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-500"><UsersRound size={14} className="text-slate-400"/>{event.total_registrations || 0} registrations <span className="px-0.5 text-slate-300">·</span><span className="capitalize">{event.mode}</span></div>
              <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
                <Link to={`/events/${event.id}`} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700">Manage event <ArrowUpRight size={13}/></Link>
                {event.status === 'published' ? <a href={`/event/${event.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-2.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100">Preview page <Eye size={14}/></a> : <Link to={`/events/${event.id}`} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100">Continue setup <ArrowUpRight size={13}/></Link>}
              </div>
            </div>
          </article>)}
        </div> : <div className="surface-card px-6 py-14 text-center"><Search size={24} className="mx-auto text-slate-300"/><p className="mt-3 text-sm font-semibold text-slate-800">No matching events</p><p className="mt-1 text-xs text-slate-500">Try a different name or status filter.</p><button onClick={() => { setQuery(''); setStatus('all') }} className="mt-4 text-xs font-semibold text-indigo-600 hover:text-indigo-800">Clear filters</button></div>}
      </>}
    </div>
  )
}
