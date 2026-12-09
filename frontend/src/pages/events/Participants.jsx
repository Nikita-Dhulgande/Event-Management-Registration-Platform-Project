import { useEffect, useState, useCallback } from 'react'
import api from '../../api/axios'
import Spinner from '../../components/Spinner'
import { Download, Search, Users, X, ChevronDown, ChevronUp } from 'lucide-react'

export default function Participants({ eventId }) {
  const [regs, setRegs] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [ticket, setTicket] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selected, setSelected] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const load = useCallback(() => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (ticket) params.set('ticket', ticket)
    if (dateFrom) params.set('date_from', dateFrom)
    if (dateTo) params.set('date_to', dateTo)
    setLoading(true)
    Promise.all([
      api.get(`/registrations/event/${eventId}/?${params}`),
      api.get(`/registrations/event/${eventId}/stats/`),
    ]).then(([r, s]) => { setRegs(r.data); setStats(s.data) })
      .finally(() => setLoading(false))
  }, [eventId, search, ticket, dateFrom, dateTo])

  useEffect(() => { load() }, [eventId])

  const openDetail = async reg => {
    setDetailLoading(true)
    setSelected({ ...reg, form_data: null })
    try {
      const { data } = await api.get(`/registrations/event/${eventId}/${reg.id}/`)
      setSelected(data)
    } catch { setSelected(reg) }
    finally { setDetailLoading(false) }
  }

  const exportCsv = async () => {
    try {
      const res = await api.get(`/registrations/event/${eventId}/export/`, { responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = `registrations-${eventId}.csv`
      a.click()
      window.URL.revokeObjectURL(url)
    } catch { }
  }

  const clearFilters = () => { setSearch(''); setTicket(''); setDateFrom(''); setDateTo('') }

  return (
    <div className="space-y-4">
      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl border border-gray-100 p-4 text-center shadow-sm">
            <p className="text-2xl font-bold text-indigo-600">{stats.total_registrations}</p>
            <p className="text-xs text-gray-500 mt-1">Total Registrations</p>
            {stats.max_registrations > 0 && (
              <p className="text-xs text-gray-400">{stats.max_registrations - stats.total_registrations} seats left</p>
            )}
          </div>
          {stats.by_ticket.map(t => (
            <div key={t.id} className="bg-white rounded-xl border border-gray-100 p-4 text-center shadow-sm">
              <p className="text-2xl font-bold text-gray-700">{t.registered}</p>
              <p className="text-xs text-gray-500 mt-1 font-medium">{t.name}</p>
              <p className="text-xs text-gray-400">{t.quantity === 0 ? 'Unlimited' : `${t.remaining ?? 0} left`}</p>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-48">
            <label className="block text-xs font-medium text-gray-500 mb-1">Search</label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
              <input value={search} onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && load()}
                placeholder="Name, email or phone..."
                className="w-full pl-8 pr-3 border border-gray-300 rounded-lg py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
            </div>
          </div>
          {stats?.by_ticket?.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Ticket</label>
              <select value={ticket} onChange={e => setTicket(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option value="">All Tickets</option>
                {stats.by_ticket.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">From</label>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">To</label>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
          </div>
          <button onClick={load} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700 font-medium">
            Filter
          </button>
          <button onClick={clearFilters} className="border border-gray-300 text-gray-500 px-3 py-2 rounded-lg text-sm hover:bg-gray-50">
            Clear
          </button>
          <button onClick={exportCsv}
            className="flex items-center gap-1.5 border border-gray-300 text-gray-600 px-4 py-2 rounded-lg text-sm hover:bg-gray-50 font-medium ml-auto">
            <Download size={14}/> Export CSV
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? <Spinner/> : regs.length === 0 ? (
          <div className="text-center py-16">
            <Users size={40} className="mx-auto text-gray-200 mb-3"/>
            <p className="text-gray-400 text-sm font-medium">No registrations found</p>
            <p className="text-gray-300 text-xs mt-1">Try adjusting your filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['#', 'Name', 'Email', 'Ticket', 'Registered At', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {regs.map((r, i) => (
                  <tr key={r.id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3 text-gray-400 text-xs">{i + 1}</td>
                    <td className="px-4 py-3 font-medium text-gray-800">{r.name}</td>
                    <td className="px-4 py-3 text-gray-600">{r.email}</td>
                    <td className="px-4 py-3">
                      {r.ticket_name
                        ? <span className="bg-indigo-50 text-indigo-700 text-xs px-2 py-0.5 rounded-full font-medium">{r.ticket_name}</span>
                        : <span className="text-gray-400">—</span>
                      }
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{new Date(r.created_at).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => openDetail(r)}
                        className="text-indigo-600 hover:text-indigo-800 text-xs font-medium hover:underline">
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-4 py-3 border-t border-gray-50 text-xs text-gray-400">
              Showing {regs.length} registration{regs.length !== 1 ? 's' : ''}
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-5">
              <h3 className="font-bold text-gray-800 text-lg">Registration Details</h3>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100">
                <X size={18}/>
              </button>
            </div>
            {detailLoading ? <Spinner/> : (
              <div className="space-y-4">
                <div className="bg-indigo-50 rounded-xl p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Registration ID</span>
                    <span className="font-mono text-xs bg-white px-2 py-0.5 rounded border border-gray-200">{selected.registration_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Name</span>
                    <span className="font-medium text-gray-800">{selected.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Email</span>
                    <span className="text-gray-700">{selected.email || '—'}</span>
                  </div>
                  {selected.phone && <div className="flex justify-between">
                    <span className="text-gray-500">Phone</span>
                    <span className="text-gray-700">{selected.phone}</span>
                  </div>}
                  <div className="flex justify-between">
                    <span className="text-gray-500">Ticket</span>
                    <span className="text-gray-700">{selected.ticket_name || 'General'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Registered At</span>
                    <span className="text-gray-700">{new Date(selected.created_at).toLocaleString()}</span>
                  </div>
                </div>

                {selected.form_data && Object.keys(selected.form_data).length > 0 && (
                  <div>
                    <h4 className="font-semibold text-gray-700 mb-3 text-sm">Form Responses</h4>
                    <div className="space-y-2">
                      {Object.entries(selected.form_data).map(([k, v]) => (
                        <div key={k} className="flex justify-between items-start gap-4 py-2 border-b border-gray-50 last:border-0">
                          <span className="text-gray-500 text-sm shrink-0">{k}</span>
                          <span className="text-gray-800 text-sm text-right">{Array.isArray(v) ? v.join(', ') : String(v)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
