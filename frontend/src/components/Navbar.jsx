import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { CalendarDays, LayoutDashboard, LogOut, Menu, Plus, X } from 'lucide-react'
import { useState } from 'react'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const handleLogout = () => { logout(); navigate('/login') }
  const closeMenu = () => setOpen(false)
  const active = path => location.pathname === path || (path === '/events' && location.pathname.startsWith('/events'))
  const navClass = path => `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${active(path) ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`
  const initials = (user?.name || 'Event Organizer').trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-[1320px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-10">
          <Link to="/dashboard" className="group flex items-center gap-2.5" onClick={closeMenu}>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-700 text-white shadow-md shadow-indigo-500/20 transition group-hover:rotate-[-4deg]">
              <CalendarDays size={18}/>
            </span>
            <span className="text-[17px] font-extrabold tracking-[-.045em] text-slate-900">Event<span className="text-indigo-600">Hub</span></span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            <Link to="/dashboard" className={navClass('/dashboard')}><LayoutDashboard size={16}/> Overview</Link>
            <Link to="/events" className={navClass('/events')}><CalendarDays size={16}/> Events</Link>
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <Link to="/events/new" className="btn-lift inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/15 hover:bg-indigo-700">
            <Plus size={16}/> Create event
          </Link>
          <span className="mx-1 h-8 w-px bg-slate-200" aria-hidden="true"/>
          <div className="flex items-center gap-2.5">
            {user?.logo
              ? <img src={user.logo} className="h-9 w-9 rounded-full border border-slate-200 object-cover" alt="Organization logo"/>
              : <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">{initials}</span>}
            <div className="max-w-36">
              <p className="truncate text-sm font-semibold text-slate-800">{user?.name || 'Organization'}</p>
              <p className="text-[11px] text-slate-500">Workspace</p>
            </div>
          </div>
          <button onClick={handleLogout} aria-label="Sign out" title="Sign out" className="ml-1 rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
            <LogOut size={17}/>
          </button>
        </div>

        <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(v => !v)}>
          {open ? <X size={21}/> : <Menu size={21}/>}
        </button>
      </div>
      {open && (
        <div className="border-t border-slate-100 bg-white px-4 py-4 shadow-lg md:hidden">
          <div className="mb-3 flex items-center gap-3 border-b border-slate-100 pb-4">
            {user?.logo ? <img src={user.logo} className="h-10 w-10 rounded-full object-cover" alt="Organization logo"/> : <span className="grid h-10 w-10 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">{initials}</span>}
            <div><p className="font-semibold text-slate-800">{user?.name || 'Organization'}</p><p className="text-xs text-slate-500">Workspace</p></div>
          </div>
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            <Link to="/dashboard" onClick={closeMenu} className={navClass('/dashboard')}><LayoutDashboard size={17}/> Overview</Link>
            <Link to="/events" onClick={closeMenu} className={navClass('/events')}><CalendarDays size={17}/> Events</Link>
            <Link to="/events/new" onClick={closeMenu} className="mt-1 flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white"><Plus size={16}/> Create event</Link>
            <button onClick={handleLogout} className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"><LogOut size={16}/> Sign out</button>
          </nav>
        </div>
      )}
    </header>
  )
}
