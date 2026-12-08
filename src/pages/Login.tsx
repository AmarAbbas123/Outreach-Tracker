import { useState, type FormEvent, type ChangeEvent } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  Link2,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Folder,
  KanbanSquare,
} from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'

interface LoginForm {
  email: string
  password: string
}

interface FieldError {
  email?: string
  password?: string
  general?: string
}

function validate(form: LoginForm): FieldError {
  const errors: FieldError = {}
  if (!form.email.trim()) errors.email = 'Email is required.'
  if (!form.password) errors.password = 'Password is required.'
  return errors
}

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const [form, setForm] = useState<LoginForm>({ email: '', password: '' })
  const [errors, setErrors] = useState<FieldError>({})
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const justRegistered = (location.state as any)?.registered === true
  const passwordReset = (location.state as any)?.passwordReset === true

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name as keyof FieldError] || errors.general) {
      setErrors((prev) => ({ ...prev, [name]: undefined, general: undefined }))
    }
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fieldErrors = validate(form)
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors)
      return
    }

    setLoading(true)
    try {
      const res = await api.post('/auth/login', {
        email: form.email,
        password: form.password,
      })

      if (res.data.success && res.data.data) {
        login(res.data.data.token, res.data.data.user)
        navigate('/app/dashboard')
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Login failed. Please check your credentials.'
      setErrors({ general: msg })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh bg-white text-slate-800 relative flex flex-col justify-center p-4 sm:p-6 overflow-x-clip">
      {/* Subtle Dot-Grid & Soft Radial Wash matching Public Pages */}
      <div
        className="fixed inset-0 pointer-events-none opacity-60 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,#000_55%,transparent_100%)]"
        style={{
          backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
        aria-hidden="true"
      />
      <div className="fixed inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-full max-w-[760px] h-[360px] bg-gradient-to-b from-indigo-100/70 via-violet-50/40 to-transparent blur-[90px]" />
      </div>

      <div className="relative z-10 w-full max-w-4xl mx-auto space-y-6">
        {/* Top Back Link */}
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 bg-white/90 px-3 py-1.5 rounded-full border border-slate-200/80 shadow-2xs transition-colors"
          >
            <ArrowLeft size={13} />
            <span>Back to website</span>
          </Link>

          <Link
            to="/signup"
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700 hidden sm:inline-flex items-center gap-1"
          >
            <span>Need a workspace? Start free</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        {/* Main Split Container */}
        <div className="rounded-3xl p-1.5 sm:p-2 bg-gradient-to-b from-slate-200/70 via-slate-100/70 to-slate-200/40 shadow-[0_20px_60px_-15px_rgba(15,23,42,0.08)]">
          <div className="rounded-[20px] bg-white border border-slate-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            {/* Left Info Panel (Desktop) */}
            <div className="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-indigo-50/70 via-slate-50/70 to-violet-50/60 border-r border-slate-200/70 p-8 flex-col justify-between space-y-8">
              <div className="space-y-6">
                <Link to="/" className="inline-flex items-center gap-2.5 group">
                  <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25">
                    <Link2 className="w-4 h-4" />
                    <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-white" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-base text-slate-900 tracking-tight">
                      Outreach<span className="text-indigo-600">Tracker</span>
                    </span>
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-white text-indigo-700 border border-indigo-200/70">
                      2.0
                    </span>
                  </div>
                </Link>

                <div className="space-y-2.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-indigo-700 bg-white border border-indigo-200/60 px-2.5 py-0.5 rounded-full">
                    <Sparkles size={11} />
                    Workspace Sign In
                  </span>
                  <h1 className="text-2xl font-semibold text-slate-900 tracking-tight leading-snug">
                    Pick up right where your campaigns left off
                  </h1>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Access your named prospect lists, AI data cleaning studio, daily follow-up tasks, and live backlink reports.
                  </p>
                </div>

                <ul className="space-y-3 text-xs text-slate-600">
                  <li className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-white border border-slate-200/80 text-indigo-600 flex items-center justify-center shrink-0 shadow-2xs">
                      <Folder size={13} />
                    </span>
                    <span>Custom named niche prospect lists</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-white border border-slate-200/80 text-violet-600 flex items-center justify-center shrink-0 shadow-2xs">
                      <KanbanSquare size={13} />
                    </span>
                    <span>9-stage drag &amp; drop pipeline board</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-white border border-slate-200/80 text-emerald-600 flex items-center justify-center shrink-0 shadow-2xs">
                      <ShieldCheck size={13} />
                    </span>
                    <span>Isolated client scopes &amp; link monitoring</span>
                  </li>
                </ul>
              </div>

              {/* Mini Preview Card */}
              <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 shadow-2xs space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-800">techcrunch.com</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200/70 font-medium text-[10px]">
                    Link Live
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">DR 92 • DoFollow Verified • Guest Post</p>
              </div>
            </div>

            {/* Right Auth Form Card */}
            <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
              {/* Mobile Brand Header */}
              <div className="lg:hidden mb-6">
                <Link to="/" className="inline-flex items-center gap-2.5">
                  <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
                    <Link2 className="w-4 h-4" />
                    <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-white" />
                  </div>
                  <span className="font-semibold text-base text-slate-900 tracking-tight">
                    Outreach<span className="text-indigo-600">Tracker</span>
                  </span>
                </Link>
              </div>

              <div className="max-w-md w-full mx-auto">
                <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight mb-1">
                  Sign in to your account
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mb-6">
                  Welcome back. Enter your credentials to open your workspace.
                </p>

                {justRegistered && (
                  <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200/80 text-emerald-800 rounded-xl text-xs flex items-center gap-2 animate-in fade-in">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                    <span>Account created! Sign in to get started.</span>
                  </div>
                )}

                {passwordReset && (
                  <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200/80 text-emerald-800 rounded-xl text-xs flex items-center gap-2 animate-in fade-in">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                    <span>Password updated! Sign in with your new password.</span>
                  </div>
                )}

                {errors.general && (
                  <div className="mb-4 p-3.5 bg-rose-50 border border-rose-200/80 text-rose-700 rounded-xl text-xs flex items-center gap-2 animate-in fade-in">
                    <AlertCircle size={16} className="text-rose-600 shrink-0" />
                    <span>{errors.general}</span>
                  </div>
                )}

                <form className="space-y-4" onSubmit={handleSubmit} noValidate>
                  {/* Email */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="you@company.com"
                      autoComplete="email"
                      className={`w-full px-3.5 py-2.5 border rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors ${
                        errors.email
                          ? 'border-rose-400 bg-rose-50/50'
                          : 'border-slate-200 bg-slate-50/50 focus:bg-white'
                      }`}
                    />
                    {errors.email && (
                      <p className="flex items-center gap-1 mt-1.5 text-xs text-rose-600">
                        <AlertCircle size={12} /> {errors.email}
                      </p>
                    )}
                  </div>

                  {/* Password */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-medium text-slate-700">
                        Password
                      </label>
                      <Link
                        to="/forgot-password"
                        className="text-xs text-indigo-600 hover:text-indigo-700 font-medium hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        placeholder="••••••••"
                        autoComplete="current-password"
                        className={`w-full px-3.5 py-2.5 pr-10 border rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors ${
                          errors.password
                            ? 'border-rose-400 bg-rose-50/50'
                            : 'border-slate-200 bg-slate-50/50 focus:bg-white'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        tabIndex={-1}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="flex items-center gap-1 mt-1.5 text-xs text-rose-600">
                        <AlertCircle size={12} /> {errors.password}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-indigo-600 text-white py-2.5 px-4 rounded-xl text-xs sm:text-sm font-medium shadow-xs transition-colors disabled:opacity-50 cursor-pointer mt-2"
                  >
                    <span>{loading ? 'Signing in...' : 'Sign in to Workspace'}</span>
                    {!loading && <ArrowRight size={15} />}
                  </button>
                </form>

                <p className="text-xs text-slate-500 text-center mt-6 pt-5 border-t border-slate-100">
                  Don&apos;t have an account?{' '}
                  <Link to="/signup" className="text-indigo-600 hover:text-indigo-700 hover:underline font-medium">
                    Create a free workspace
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
