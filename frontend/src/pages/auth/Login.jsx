import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { CalendarDays, Eye, EyeOff, Sparkles } from 'lucide-react'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)

  const validate = () => {
    const e = {}
    if (!form.email.trim()) e.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address'
    if (!form.password) e.password = 'Password is required'
    else if (form.password.length < 6) e.password = 'Password must be at least 6 characters'
    return e
  }

  const submit = async e => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    setLoading(true)
    try {
      await login(form.email, form.password)
      navigate('/dashboard')
    } catch (error) {
      if (error.response?.status === 401) {
        setErrors({ password: 'Invalid email or password' })
      } else {
        setErrors({ password: error.message || 'Could not reach the API. Check the deployment configuration and try again.' })
      }
    } finally {
      setLoading(false)
    }
  }

  const cls = key => `w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors[key] ? 'border-red-400 bg-red-50' : 'border-gray-300'}`

  return (
    <div className="auth-page">
      <aside className="auth-art">
        <Link to="/login" className="auth-brand auth-art-brand w-fit"><span className="auth-brand-mark"><CalendarDays size={19}/></span>EventHub</Link>
        <div className="auth-art-copy"><span className="auth-kicker"><Sparkles size={15}/> Make every event count</span><h2>Good events bring people together.</h2><p>Build a beautiful event page, welcome your attendees and keep every detail organized in one workspace.</p></div>
        <p className="auth-art-foot">A calmer way to plan, publish and grow your events.</p>
      </aside>
      <main className="auth-panel">
      <div className="auth-card">
        <div className="mb-8"><p className="page-eyebrow">WELCOME BACK</p><h1 className="mt-2 text-2xl font-bold tracking-[-.04em] text-slate-900">Sign in to your workspace</h1><p className="mt-2 text-sm text-slate-500">Enter your details to continue managing your events.</p></div>
        <form onSubmit={submit} noValidate className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Work email</label>
            <input type="email" value={form.email}
              onChange={e => { setForm({...form, email: e.target.value}); setErrors(er => ({...er, email: ''})) }}
              className={cls('email') + ' !rounded-xl !px-3.5 !py-3 text-sm'} placeholder="you@organization.com" autoComplete="email"/>
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Password</label>
            <div className="relative">
              <input type={showPass ? 'text' : 'password'} value={form.password}
                onChange={e => { setForm({...form, password: e.target.value}); setErrors(er => ({...er, password: ''})) }}
                className={cls('password') + ' !rounded-xl !px-3.5 !py-3 pr-11 text-sm'} placeholder="Enter your password" autoComplete="current-password"/>
              <button type="button" onClick={() => setShowPass(s => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showPass ? <EyeOff size={18}/> : <Eye size={18}/>}
              </button>
            </div>
            {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
          </div>
          <button type="submit" disabled={loading}
            className="btn-lift mt-2 w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/15 hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          New to EventHub? <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-800">Create an organization account</Link>
        </p>
      </div>
      </main>
    </div>
  )
}
