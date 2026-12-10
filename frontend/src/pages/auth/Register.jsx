import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import { CalendarDays, Eye, EyeOff, Sparkles } from 'lucide-react'

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', description: '' })
  const [logo, setLogo] = useState(null)
  const [logoError, setLogoError] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)

  const set = (k, v) => { setForm(f => ({...f, [k]: v})); setErrors(e => ({...e, [k]: ''})) }

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Organization name is required'
    else if (form.name.trim().length < 2) e.name = 'Name must be at least 2 characters'

    if (!form.email.trim()) e.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address'

    if (!form.phone.trim()) e.phone = 'Phone number is required'
    else if (!/^\+?[\d\s\-()\[\]]{7,15}$/.test(form.phone)) e.phone = 'Enter a valid phone number'

    if (!form.password) e.password = 'Password is required'
    else if (form.password.length < 8) e.password = 'Password must be at least 8 characters'
    else if (!/[A-Z]/.test(form.password)) e.password = 'Password must contain at least one uppercase letter'
    else if (!/[0-9]/.test(form.password)) e.password = 'Password must contain at least one number'

    return e
  }

  const handleLogo = e => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setLogoError('Only image files are allowed'); return }
    if (file.size > 2 * 1024 * 1024) { setLogoError('Logo must be under 2MB'); return }
    setLogoError('')
    setLogo(file)
  }

  const submit = async e => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => fd.append(k, v))
      if (logo) fd.append('logo', logo)
      await api.post('/auth/register/', fd)
      toast.success('Account created! Please login.')
      navigate('/login')
    } catch (err) {
      const data = err.response?.data
      if (data && typeof data === 'object') {
        const mapped = {}
        if (data.email) mapped.email = data.email[0]
        if (data.phone) mapped.phone = data.phone[0]
        if (data.password) mapped.password = data.password[0]
        if (data.name) mapped.name = data.name[0]
        if (Object.keys(mapped).length) { setErrors(mapped); return }

        const detail = data.detail || data.non_field_errors?.[0]
        if (detail) {
          toast.error(detail)
          return
        }
      }
      if (!err.response) {
        toast.error(err.message || 'Cannot reach the API. Check VITE_API_BASE_URL and the API CORS settings.')
      } else if (err.response.status >= 500) {
        toast.error('The server could not create the account. Check the API deployment logs and database migrations.')
      } else {
        toast.error(err.message || 'Registration failed. Please check the details and try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const cls = key => `w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors[key] ? 'border-red-400 bg-red-50' : 'border-gray-300'}`

  return (
    <div className="auth-page">
      <aside className="auth-art">
        <Link to="/register" className="auth-brand auth-art-brand w-fit"><span className="auth-brand-mark"><CalendarDays size={19}/></span>EventHub</Link>
        <div className="auth-art-copy"><span className="auth-kicker"><Sparkles size={15}/> Your next chapter starts here</span><h2>Turn your event idea into a moment.</h2><p>Create a workspace for your organization, then design an event experience your guests will remember.</p></div>
        <p className="auth-art-foot">Set up your organization once. Create as many events as you need.</p>
      </aside>
      <main className="auth-panel">
      <div className="auth-card">
        <div className="mb-7"><p className="page-eyebrow">GET STARTED</p><h1 className="mt-2 text-2xl font-bold tracking-[-.04em] text-slate-900">Create your workspace</h1><p className="mt-2 text-sm text-slate-500">Tell us a little about your organization to get started.</p></div>
        <form onSubmit={submit} noValidate className="space-y-4">

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Organization name <span className="text-rose-500">*</span></label>
            <input value={form.name} onChange={e => set('name', e.target.value)}
              className={cls('name') + ' !rounded-xl !px-3.5 !py-3 text-sm'} placeholder="e.g. Northstar Events" autoComplete="organization"/>
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Work email <span className="text-rose-500">*</span></label>
            <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
              className={cls('email') + ' !rounded-xl !px-3.5 !py-3 text-sm'} placeholder="you@organization.com" autoComplete="email"/>
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Phone number <span className="text-rose-500">*</span></label>
            <input type="tel" value={form.phone} onChange={e => set('phone', e.target.value)}
              className={cls('phone') + ' !rounded-xl !px-3.5 !py-3 text-sm'} placeholder="+1 555 000 0000" autoComplete="tel"/>
            {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Password <span className="text-rose-500">*</span></label>
            <div className="relative">
              <input type={showPass ? 'text' : 'password'} value={form.password}
                onChange={e => set('password', e.target.value)}
                className={cls('password') + ' !rounded-xl !px-3.5 !py-3 pr-11 text-sm'} placeholder="At least 8 characters" autoComplete="new-password"/>
              <button type="button" onClick={() => setShowPass(s => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showPass ? <EyeOff size={18}/> : <Eye size={18}/>}
              </button>
            </div>
            {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">About your organization <span className="font-normal text-slate-400">(optional)</span></label>
            <textarea value={form.description} onChange={e => set('description', e.target.value)}
              rows={3} placeholder="Brief description of your organization"
              className="w-full rounded-xl border px-3.5 py-3 text-sm"/>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Organization logo <span className="font-normal text-slate-400">(optional · max 2 MB)</span></label>
            <input type="file" accept="image/*" onChange={handleLogo}
              className="w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-100 file:px-3 file:py-2 file:font-semibold file:text-indigo-700 hover:border-indigo-300"/>
            {logoError && <p className="text-xs text-red-500 mt-1">{logoError}</p>}
            {logo && <p className="text-xs text-green-600 mt-1">✓ {logo.name}</p>}
          </div>

          <button type="submit" disabled={loading}
            className="btn-lift mt-1 w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/15 hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">
            {loading ? 'Creating workspace…' : 'Create workspace'}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-500">
          Already have an account? <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-800">Sign in</Link>
        </p>
      </div>
      </main>
    </div>
  )
}
