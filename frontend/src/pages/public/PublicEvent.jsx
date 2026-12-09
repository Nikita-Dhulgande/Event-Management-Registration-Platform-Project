import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import axios from 'axios'

const api = { get: (url) => axios.get('/api' + url), post: (url, data) => axios.post('/api' + url, data) }
import Spinner from '../../components/Spinner'
import { Calendar, MapPin, Clock, Users, CheckCircle, Mail, Phone, Globe } from 'lucide-react'

export default function PublicEvent() {
  const { slug } = useParams()
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [registered, setRegistered] = useState(false)
  const [regData, setRegData] = useState(null)

  useEffect(() => {
    api.get(`/events/public/${slug}/`)
      .then(r => setEvent(r.data))
      .catch(() => setError('Event not found or not published'))
      .finally(() => setLoading(false))
  }, [slug])

  if (loading) return <Spinner/>
  if (error) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <p className="text-5xl mb-4">🔍</p>
        <h1 className="text-xl font-bold text-gray-800 mb-2">Event Not Found</h1>
        <p className="text-gray-500">{error}</p>
      </div>
    </div>
  )
  if (!event) return null

  const lp = event.landing_page
  const primaryColor = lp?.primary_color || '#6366f1'
  const secondaryColor = lp?.secondary_color || '#f59e0b'
  const fontFamily = lp?.font_family || 'Inter'
  const template = lp?.template || 'modern'

  if (registered) return <ConfirmationPage reg={regData} event={event} primaryColor={primaryColor}/>

  return (
    <div style={{ fontFamily }} className="min-h-screen bg-gray-50">
      {/* Hero Banner */}
      <div className="relative overflow-hidden" style={{ backgroundColor: primaryColor }}>
        {event.banner && (
          <img src={event.banner} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20"/>
        )}
        <div className="relative max-w-6xl mx-auto px-6 py-20 text-center text-white">
          {event.logo && (
            <img src={event.logo} alt="logo"
              className="w-20 h-20 rounded-full mx-auto mb-5 object-cover border-4 border-white/40 shadow-lg"/>
          )}
          <div className="inline-block bg-white/20 text-white text-xs font-semibold px-3 py-1 rounded-full mb-4 uppercase tracking-wider">
            {event.category}
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold mb-4 leading-tight">
            {lp?.heading || event.name}
          </h1>
          {lp?.highlights && (
            <p className="text-xl opacity-90 mb-6 max-w-2xl mx-auto">{lp.highlights}</p>
          )}
          <div className="flex flex-wrap justify-center gap-6 text-sm mt-6">
            <span className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full">
              <Calendar size={15}/> {new Date(event.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
            <span className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full">
              <Clock size={15}/> {event.start_time} – {event.end_time}
            </span>
            {event.venue && (
              <span className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full">
                <MapPin size={15}/> {event.venue}
              </span>
            )}
            <span className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full">
              <Users size={15}/> {event.total_registrations} registered
            </span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className={`grid gap-8 ${template === 'minimal' ? 'grid-cols-1 max-w-3xl mx-auto' : 'grid-cols-1 lg:grid-cols-3'}`}>

          {/* Main Content */}
          <div className={`space-y-6 ${template === 'minimal' ? '' : 'lg:col-span-2'}`}>
            {/* About (always show description if no sections) */}
            {(!lp?.sections || lp.sections.filter(s => s.is_visible).length === 0) && (
              <SectionCard title="About the Event" primaryColor={primaryColor}>
                <p className="text-gray-700 leading-relaxed">{event.description}</p>
              </SectionCard>
            )}

            {lp?.sections?.filter(s => s.is_visible).map(sec => (
              <PublicSection key={sec.id} section={sec} primaryColor={primaryColor} secondaryColor={secondaryColor}/>
            ))}
          </div>

          {/* Registration Sidebar */}
          {template !== 'minimal' && (
            <div className="lg:col-span-1">
              <div className="sticky top-6">
                <RegistrationForm event={event} primaryColor={primaryColor}
                  onSuccess={data => { setRegData(data); setRegistered(true) }}/>
              </div>
            </div>
          )}
        </div>

        {/* Minimal template: registration at bottom */}
        {template === 'minimal' && (
          <div className="max-w-xl mx-auto mt-8">
            <RegistrationForm event={event} primaryColor={primaryColor}
              onSuccess={data => { setRegData(data); setRegistered(true) }}/>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-gray-200 mt-12 py-6 text-center text-sm text-gray-400">
        <p>Organized by <strong className="text-gray-600">{event.organizer_name}</strong></p>
        <p className="mt-1">
          <a href={`mailto:${event.contact_email}`} className="hover:text-indigo-600">{event.contact_email}</a>
          {event.contact_phone && <span> · {event.contact_phone}</span>}
        </p>
        <p className="mt-2 text-xs">Powered by <span style={{ color: primaryColor }} className="font-semibold">EventHub</span></p>
      </footer>
    </div>
  )
}

function SectionCard({ title, primaryColor, children }) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <h2 className="text-xl font-bold mb-4" style={{ color: primaryColor }}>{title}</h2>
      {children}
    </div>
  )
}

function PublicSection({ section, primaryColor, secondaryColor }) {
  const { section_type: type, content, title } = section
  return (
    <SectionCard title={title} primaryColor={primaryColor}>
      {type === 'about' && <p className="text-gray-700 leading-relaxed whitespace-pre-line">{content.text}</p>}

      {type === 'venue' && (
        <div className="space-y-3 text-gray-700">
          {content.address && (
            <div className="flex items-start gap-3">
              <MapPin size={18} className="mt-0.5 shrink-0" style={{ color: primaryColor }}/>
              <p>{content.address}</p>
            </div>
          )}
          {content.details && <p className="text-gray-600">{content.details}</p>}
          {content.map_link && (
            <a href={content.map_link} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium hover:underline" style={{ color: primaryColor }}>
              <Globe size={14}/> View on Map →
            </a>
          )}
        </div>
      )}

      {type === 'contact' && (
        <div className="space-y-3">
          {content.email && (
            <a href={`mailto:${content.email}`} className="flex items-center gap-3 text-gray-700 hover:text-indigo-600">
              <Mail size={16} style={{ color: primaryColor }}/> {content.email}
            </a>
          )}
          {content.phone && (
            <div className="flex items-center gap-3 text-gray-700">
              <Phone size={16} style={{ color: primaryColor }}/> {content.phone}
            </div>
          )}
          {content.website && (
            <a href={content.website} target="_blank" rel="noreferrer"
              className="flex items-center gap-3 text-gray-700 hover:text-indigo-600">
              <Globe size={16} style={{ color: primaryColor }}/> {content.website}
            </a>
          )}
        </div>
      )}

      {type === 'schedule' && (
        <div className="space-y-4">
          {(content.items || []).map((item, i) => (
            <div key={i} className="flex gap-4">
              <div className="flex flex-col items-center">
                <div className="w-3 h-3 rounded-full mt-1 shrink-0" style={{ backgroundColor: primaryColor }}/>
                {i < (content.items.length - 1) && <div className="w-0.5 flex-1 mt-1" style={{ backgroundColor: primaryColor + '40' }}/>}
              </div>
              <div className="pb-4">
                <p className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: primaryColor }}>{item.time}</p>
                <p className="font-semibold text-gray-800">{item.title}</p>
                {item.description && <p className="text-sm text-gray-500 mt-0.5">{item.description}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {type === 'speakers' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {(content.items || []).map((item, i) => (
            <div key={i} className="text-center p-4 rounded-xl border border-gray-100 hover:border-indigo-200 transition">
              <div className="w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center text-white font-bold text-lg"
                style={{ backgroundColor: primaryColor }}>
                {item.name?.charAt(0) || '?'}
              </div>
              <p className="font-semibold text-gray-800 text-sm">{item.name}</p>
              {item.role && <p className="text-xs text-gray-500 mt-0.5">{item.role}</p>}
              {item.bio && <p className="text-xs text-gray-400 mt-2 line-clamp-2">{item.bio}</p>}
            </div>
          ))}
        </div>
      )}

      {type === 'sponsors' && (
        <div className="flex flex-wrap gap-3">
          {(content.items || []).map((item, i) => (
            <div key={i} className="border-2 border-gray-100 rounded-xl px-5 py-3 text-center hover:border-indigo-200 transition">
              <p className="font-semibold text-gray-800">{item.name}</p>
              {item.tier && (
                <span className="text-xs px-2 py-0.5 rounded-full font-medium mt-1 inline-block"
                  style={{ backgroundColor: primaryColor + '20', color: primaryColor }}>
                  {item.tier}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {type === 'faq' && (
        <div className="space-y-3">
          {(content.items || []).map((item, i) => (
            <details key={i} className="group border border-gray-200 rounded-xl overflow-hidden">
              <summary className="flex items-center justify-between px-4 py-3 font-medium text-gray-800 cursor-pointer list-none hover:bg-gray-50">
                {item.question}
                <span className="text-gray-400 group-open:rotate-180 transition-transform">▾</span>
              </summary>
              <p className="px-4 pb-4 text-gray-600 text-sm leading-relaxed">{item.answer}</p>
            </details>
          ))}
        </div>
      )}
    </SectionCard>
  )
}

function RegistrationForm({ event, primaryColor, onSuccess }) {
  const [formData, setFormData] = useState({})
  const [ticketId, setTicketId] = useState('')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  const hasTickets = event.ticket_categories?.length > 0
  const hasFields = event.form_fields?.length > 0
  const isClosed = event.status !== 'published'

  const validate = () => {
    const errs = {}
    if (hasTickets && !ticketId) errs._ticket = 'Please select a ticket category'
    event.form_fields?.forEach(field => {
      const val = formData[field.label]
      const isEmpty = !val || (Array.isArray(val) && val.length === 0) || val === ''
      if (field.is_required && isEmpty) errs[field.label] = 'This field is required'
      if (field.field_type === 'email' && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val))
        errs[field.label] = 'Enter a valid email address'
      if (field.field_type === 'phone' && val && !/^\+?[\d\s\-()\[\]]{7,15}$/.test(val))
        errs[field.label] = 'Enter a valid phone number'
    })
    return errs
  }

  const submit = async e => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      const payload = { form_data: formData }
      if (hasTickets) payload.ticket_category_id = Number(ticketId)
      const { data } = await api.post(`/registrations/public/${event.slug}/`, payload)
      onSuccess(data)
    } catch (err) {
      const msg = err.response?.data
      if (msg && typeof msg === 'object') {
        setErrors({ _general: Object.values(msg).flat().join(' ') })
      } else {
        setErrors({ _general: 'Registration failed. Please try again.' })
      }
    } finally { setLoading(false) }
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
      <div className="p-5 text-white" style={{ backgroundColor: primaryColor }}>
        <h3 className="font-bold text-lg">Register Now</h3>
        <p className="text-sm opacity-90 mt-0.5">Free · {event.total_registrations} already registered</p>
      </div>

      <div className="p-5">
        {isClosed ? (
          <div className="text-center py-6">
            <XCircleIcon className="mx-auto mb-2 text-red-400" size={32}/>
            <p className="font-medium text-gray-700">Registration Closed</p>
            <p className="text-sm text-gray-400 mt-1">This event is no longer accepting registrations.</p>
          </div>
        ) : !hasFields ? (
          <div className="text-center py-6">
            <p className="text-amber-600 font-medium text-sm">⚠ Form not configured yet</p>
            <p className="text-gray-400 text-xs mt-1">The organizer hasn't set up the registration form. Check back later.</p>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-4">
            {errors._general && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-3 rounded-lg">{errors._general}</div>
            )}

            {hasTickets && (
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                  Ticket Category <span className="text-red-500">*</span>
                </label>
                <select value={ticketId}
                  onChange={e => { setTicketId(e.target.value); setErrors(er => ({...er, _ticket: ''})) }}
                  className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 ${errors._ticket ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
                  style={{ '--tw-ring-color': primaryColor }}>
                  <option value="">Select a ticket...</option>
                  {event.ticket_categories.map(t => (
                    <option key={t.id} value={t.id} disabled={t.remaining === 0}>
                      {t.name}
                      {t.remaining === 0 ? ' — Sold Out' : t.remaining !== null ? ` (${t.remaining} left)` : ' (Unlimited)'}
                    </option>
                  ))}
                </select>
                {errors._ticket && <p className="text-xs text-red-500 mt-1">{errors._ticket}</p>}
              </div>
            )}

            {event.form_fields?.map(field => (
              <FormFieldInput key={field.id} field={field}
                value={formData[field.label] ?? ''}
                onChange={v => { setFormData(d => ({...d, [field.label]: v})); setErrors(er => ({...er, [field.label]: ''})) }}
                error={errors[field.label]}/>
            ))}

            <button type="submit" disabled={loading}
              className="w-full text-white py-3 rounded-xl font-semibold hover:opacity-90 disabled:opacity-60 transition text-sm mt-2"
              style={{ backgroundColor: primaryColor }}>
              {loading ? 'Registering...' : 'Complete Registration →'}
            </button>

            <p className="text-xs text-gray-400 text-center">Free registration · No payment required</p>
          </form>
        )}
      </div>
    </div>
  )
}

function XCircleIcon({ size, className }) {
  return <div className={`text-4xl ${className}`}>✕</div>
}

function FormFieldInput({ field, value, onChange, error }) {
  const cls = `w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 transition ${error ? 'border-red-400 bg-red-50' : 'border-gray-300 hover:border-gray-400'}`

  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
        {field.label} {field.is_required && <span className="text-red-500 normal-case font-normal">*</span>}
      </label>
      {field.field_type === 'textarea' && (
        <textarea value={value} onChange={e => onChange(e.target.value)} rows={3}
          className={cls} placeholder={field.placeholder}/>
      )}
      {field.field_type === 'dropdown' && (
        <select value={value} onChange={e => onChange(e.target.value)} className={cls}>
          <option value="">Select an option...</option>
          {field.options?.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      )}
      {field.field_type === 'radio' && (
        <div className="space-y-2">
          {field.options?.map(o => (
            <label key={o} className="flex items-center gap-2.5 cursor-pointer group">
              <input type="radio" name={field.label} value={o} checked={value === o}
                onChange={() => onChange(o)} className="text-indigo-600 w-4 h-4"/>
              <span className="text-sm text-gray-700 group-hover:text-gray-900">{o}</span>
            </label>
          ))}
        </div>
      )}
      {field.field_type === 'checkbox' && (
        <div className="space-y-2">
          {field.options?.map(o => {
            const checked = Array.isArray(value) ? value.includes(o) : false
            return (
              <label key={o} className="flex items-center gap-2.5 cursor-pointer group">
                <input type="checkbox" checked={checked} className="text-indigo-600 w-4 h-4 rounded"
                  onChange={e => {
                    const arr = Array.isArray(value) ? [...value] : []
                    onChange(e.target.checked ? [...arr, o] : arr.filter(x => x !== o))
                  }}/>
                <span className="text-sm text-gray-700 group-hover:text-gray-900">{o}</span>
              </label>
            )
          })}
        </div>
      )}
      {!['textarea', 'dropdown', 'radio', 'checkbox'].includes(field.field_type) && (
        <input type={field.field_type === 'phone' ? 'tel' : field.field_type}
          value={value} onChange={e => onChange(e.target.value)}
          className={cls} placeholder={field.placeholder}/>
      )}
      {error && <p className="text-xs text-red-500 mt-1 flex items-center gap-1">⚠ {error}</p>}
    </div>
  )
}

function ConfirmationPage({ reg, event, primaryColor }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
          <CheckCircle size={44} className="text-green-500"/>
        </div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">You're Registered! 🎉</h1>
        {reg.email
          ? <p className="text-gray-500 mb-6 text-sm">
              Confirmation sent to <strong className="text-gray-700">{reg.email}</strong>
            </p>
          : <p className="text-gray-500 mb-6 text-sm">Your registration is confirmed.</p>
        }

        <div className="bg-gray-50 rounded-xl p-5 text-left space-y-3 text-sm mb-6 border border-gray-100">
          <div className="flex justify-between items-center pb-2 border-b border-gray-100">
            <span className="text-gray-500">Registration ID</span>
            <span className="font-mono text-xs bg-white border border-gray-200 px-2 py-1 rounded">{reg.registration_id}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Event</span>
            <span className="font-semibold text-gray-800 text-right max-w-48">{event.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Date</span>
            <span className="text-gray-700">{new Date(event.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Time</span>
            <span className="text-gray-700">{event.start_time} – {event.end_time}</span>
          </div>
          {event.venue && (
            <div className="flex justify-between">
              <span className="text-gray-500">Venue</span>
              <span className="text-gray-700 text-right max-w-48">{event.venue}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-gray-500">Ticket</span>
            <span className="font-medium" style={{ color: primaryColor }}>{reg.ticket_name || 'General'}</span>
          </div>
          {reg.name && (
            <div className="flex justify-between">
              <span className="text-gray-500">Name</span>
              <span className="text-gray-700">{reg.name}</span>
            </div>
          )}
        </div>

        <p className="text-xs text-gray-400 mb-5">
          Please save your Registration ID: <strong className="font-mono">{reg.registration_id}</strong>
        </p>

        <a href="/" className="inline-flex items-center gap-1 text-sm font-medium hover:underline"
          style={{ color: primaryColor }}>
          ← Back to Home
        </a>
      </div>
    </div>
  )
}
