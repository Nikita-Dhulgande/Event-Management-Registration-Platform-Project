import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import Spinner from '../../components/Spinner'
import { ArrowRight, ArrowUpRight, CalendarDays, Clock3, Plus, Sparkles, TicketCheck, UsersRound } from 'lucide-react'

const formatDate = value => value ? new Date(`${value}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Date to be announced'

function StatCard({ label, value, note, icon: Icon, tone }) {
  return (
    <article className="surface-card group p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/[.04] sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-bold tracking-[-.045em] text-slate-900">{value ?? '—'}</p>
          <p className="mt-1.5 text-xs text-slate-400">{note}</p>
        </div>
        <span className={`grid h-11 w-11 place-items-center rounded-2xl ${tone}`}><Icon size={20}/></span>
      </div>
    </article>
  )
}

function EventRow({ event }) {
  const status = {
    published: 'bg-emerald-50 text-emerald-700 ring-emerald-600/10',
    draft: 'bg-amber-50 text-amber-700 ring-amber-600/10',
    closed: 'bg-slate-100 text-slate-600 ring-slate-500/10',
  }[event.status] || 'bg-slate-100 text-slate-600 ring-slate-500/10'
  return (
    <Link to={`/events/${event.id}`} className="group flex items-center gap-3 rounded-xl p-3 transition hover:bg-slate-50 sm:gap-4">
      {event.banner ? <img src={event.banner} className="h-12 w-12 shrink-0 rounded-xl object-cover" alt=""/> :
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><CalendarDays size={19}/></span>}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-800 transition group-hover:text-indigo-700">{event.name}</p>
        <p className="mt-1 truncate text-xs text-slate-500">{formatDate(event.date)} <span className="px-1 text-slate-300">·</span> {event.total_registrations || 0} registrations</p>
      </div>
      <span className={`hidden rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ring-inset sm:inline-flex ${status}`}>{event.status}</span>
      <ArrowUpRight size={16} className="shrink-0 text-slate-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-indigo-500"/>
    </Link>
  )
}

function EmptyPanel({ title, description, action, to }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center px-5 py-8 text-center">
      <span className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-slate-100 text-slate-500"><CalendarDays size={20}/></span>
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">{description}</p>
      {action && <Link to={to} className="mt-4 text-xs font-semibold text-indigo-600 hover:text-indigo-800">{action} <span aria-hidden="true">→</span></Link>}
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/events/dashboard/')
      .then(r => setData(r.data))
      .catch(() => setError('We could not load your workspace. Please refresh the page to try again.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner/>
  if (error) return <div className="page-shell"><div className="surface-card p-8 text-center"><p className="font-semibold text-slate-800">Something went wrong</p><p className="mt-2 text-sm text-slate-500">{error}</p></div></div>

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there'
  return (
    <div className="page-shell">
      <section className="relative mb-7 overflow-hidden rounded-[22px] bg-gradient-to-r from-[#26245f] via-[#38359a] to-[#5d50e8] px-6 py-7 text-white shadow-xl shadow-indigo-900/10 sm:px-8 sm:py-8">
        <div className="subtle-grid absolute inset-0 opacity-50" aria-hidden="true"/>
        <div className="absolute -right-12 -top-24 h-72 w-72 rounded-full border border-white/10" aria-hidden="true"/>
        <div className="absolute -right-1 -top-14 h-52 w-52 rounded-full border border-white/10" aria-hidden="true"/>
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-indigo-100"><Sparkles size={13}/> YOUR EVENT WORKSPACE</div>
            <h1 className="text-3xl font-bold tracking-[-.045em] sm:text-[38px]">Good to see you, {firstName}.</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-indigo-100/80">Everything you need to bring your next event to life, all in one place.</p>
          </div>
          <Link to="/events/new" className="btn-lift inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-indigo-700 shadow-lg shadow-indigo-950/10 hover:bg-indigo-50">
            <Plus size={17}/> Create an event
          </Link>
        </div>
      </section>

      <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3" aria-label="Workspace statistics">
        <StatCard label="Total events" value={data.total_events} note="Created in your workspace" icon={CalendarDays} tone="bg-indigo-50 text-indigo-600"/>
        <StatCard label="Published events" value={data.active_events} note="Visible to your audience" icon={TicketCheck} tone="bg-emerald-50 text-emerald-600"/>
        <StatCard label="Registrations" value={data.total_registrations} note="Across all your events" icon={UsersRound} tone="bg-violet-50 text-violet-600"/>
      </section>

      <section className="mb-7 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="surface-card overflow-hidden p-4 sm:p-5">
          <div className="mb-2 flex items-center justify-between px-2 pt-1">
            <div><p className="text-sm font-bold text-slate-900">Coming up</p><p className="mt-1 text-xs text-slate-500">Your next events</p></div>
            <Link to="/events" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800">All events <ArrowRight size={13}/></Link>
          </div>
          {data.upcoming_events.length ? <div className="mt-2 divide-y divide-slate-100">{data.upcoming_events.map(event => <EventRow key={event.id} event={event}/>)}</div> :
            <EmptyPanel title="Your calendar is open" description="Create an event and it will show up here when it's ready." action="Create your first event" to="/events/new"/>}
        </div>
        <div className="surface-card overflow-hidden p-4 sm:p-5">
          <div className="mb-2 flex items-center justify-between px-2 pt-1">
            <div><p className="text-sm font-bold text-slate-900">Past events</p><p className="mt-1 text-xs text-slate-500">A look back at what you hosted</p></div>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-slate-500"><Clock3 size={17}/></span>
          </div>
          {data.past_events.length ? <div className="mt-2 divide-y divide-slate-100">{data.past_events.map(event => <EventRow key={event.id} event={event}/>)}</div> :
            <EmptyPanel title="No past events yet" description="Completed events will appear here so you can revisit their results."/>}
        </div>
      </section>

      <section className="surface-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div><p className="text-sm font-bold text-slate-900">Recent registrations</p><p className="mt-1 text-xs text-slate-500">The latest people joining your events</p></div>
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><UsersRound size={17}/></span>
        </div>
        {data.recent_registrations.length ? <>
          <div className="hidden overflow-x-auto sm:block"><table className="w-full text-left text-sm">
            <thead className="bg-slate-50/70 text-[10px] font-bold uppercase tracking-[.1em] text-slate-500"><tr>
              <th className="px-6 py-3">Participant</th><th className="px-6 py-3">Event</th><th className="px-6 py-3">Ticket</th><th className="px-6 py-3">Registered</th>
            </tr></thead><tbody className="divide-y divide-slate-100">{data.recent_registrations.map(r => <tr key={r.id} className="transition hover:bg-slate-50/70">
              <td className="px-6 py-3.5"><p className="font-semibold text-slate-800">{r.name}</p><p className="mt-0.5 text-xs text-slate-500">{r.email}</p></td>
              <td className="px-6 py-3.5 text-slate-600">{r.event_name}</td><td className="px-6 py-3.5"><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">{r.ticket_name || 'General'}</span></td>
              <td className="px-6 py-3.5 text-xs text-slate-500">{new Date(r.created_at).toLocaleDateString()}</td>
            </tr>)}</tbody></table></div>
          <div className="divide-y divide-slate-100 sm:hidden">{data.recent_registrations.map(r => <div key={r.id} className="flex items-start justify-between gap-3 px-5 py-3.5">
            <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{r.name}</p><p className="truncate text-xs text-slate-500">{r.event_name} · {r.email}</p></div><span className="shrink-0 text-[11px] text-slate-400">{new Date(r.created_at).toLocaleDateString()}</span>
          </div>)}</div>
        </> : <div className="flex flex-col items-center px-5 py-12 text-center"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-slate-100 text-slate-500"><UsersRound size={20}/></span><p className="mt-3 text-sm font-semibold text-slate-800">No registrations yet</p><p className="mt-1 text-xs text-slate-500">Once your event is published, registrations will appear here.</p></div>}
      </section>
    </div>
  )
}
