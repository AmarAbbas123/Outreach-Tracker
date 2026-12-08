import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Link2,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  KeyRound,
  ShieldCheck,
} from 'lucide-react'
import api from '../api/client'

function getPasswordStrength(password: string): {
  score: number
  label: string
  color: string
} {
  if (password.length === 0) return { score: 0, label: '', color: '' }
  let score = 0
  if (password.length >= 8) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++

  if (score <= 1) return { score, label: 'Weak', color: 'bg-rose-500' }
  if (score === 2) return { score, label: 'Fair', color: 'bg-amber-500' }
  if (score === 3) return { score, label: 'Good', color: 'bg-indigo-500' }
  return { score, label: 'Strong', color: 'bg-emerald-500' }
}

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const urlToken = searchParams.get('token') || ''

  const [token, setToken] = useState(urlToken)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const strength = getPasswordStrength(password)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')

    if (!token.trim()) {
      setError('Reset token is missing. Please request a new password reset link.')
      return
    }
    if (password.length < 8) {
      setError('New password must be at least 8 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const res = await api.post('/auth/reset-password', {
        token: token.trim(),
        password,
      })

      if (res.data?.success) {
        navigate('/login', { state: { passwordReset: true } })
      }
    } catch (err: any) {
      const responseData = err.response?.data
      const msg = !err.response
        ? 'Cannot connect to the API server. Please make sure the backend server is running on port 5000.'
        : typeof responseData === 'string'
        ? responseData
        : responseData?.message ||
          responseData?.errors?.[0]?.message ||
          'Reset link is invalid or expired. Please request a new one.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh bg-white text-slate-800 relative flex flex-col justify-center p-4 sm:p-6 overflow-x-clip">
      {/* Subtle Dot-Grid & Soft Radial Wash */}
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
        <div className="flex items-center justify-between">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 bg-white/90 px-3 py-1.5 rounded-full border border-slate-200/80 shadow-2xs transition-colors"
          >
            <ArrowLeft size={13} />
            <span>Back to sign in</span>
          </Link>

          <Link
            to="/forgot-password"
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700 hidden sm:inline-flex items-center gap-1"
          >
            <span>Request new link</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        {/* Main Split Container */}
        <div className="rounded-3xl p-1.5 sm:p-2 bg-gradient-to-b from-slate-200/70 via-slate-100/70 to-slate-200/40 shadow-[0_20px_60px_-15px_rgba(15,23,42,0.08)]">
          <div className="rounded-[20px] bg-white border border-slate-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            {/* Left Info Panel (Desktop) */}
            <div className="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-indigo-50/70 via-slate-50/70 to-violet-50/60 border-r border-slate-200/70 p-8 flex-col justify-between space-y-8">
              <div className="space-y-6">
                <Link to="/" className="inline-flex items-center gap-2.5">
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
                    <KeyRound size={11} />
                    Set New Password
                  </span>
                  <h1 className="text-2xl font-semibold text-slate-900 tracking-tight leading-snug">
                    Choose a strong password for your workspace
                  </h1>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Use at least 8 characters combining uppercase letters, numbers, and symbols.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 shadow-2xs flex items-start gap-2.5">
                <ShieldCheck size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  After saving, previous reset tokens are invalidated and you&apos;ll sign in cleanly with your new password.
                </p>
              </div>
            </div>

            {/* Right Reset Form */}
            <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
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
                  Reset your password
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mb-6">
                  Enter and confirm your new password below.
                </p>

                {error && (
                  <div className="mb-4 p-3.5 bg-rose-50 border border-rose-200/80 text-rose-700 rounded-xl text-xs flex items-start gap-2 animate-in fade-in">
                    <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p>{error}</p>
                      <Link
                        to="/forgot-password"
                        className="inline-block text-indigo-700 font-medium hover:underline"
                      >
                        Request a fresh reset link →
                      </Link>
                    </div>
                  </div>
                )}

                <form className="space-y-4" onSubmit={handleSubmit} noValidate>
                  {!urlToken && (
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Reset Token
                      </label>
                      <input
                        type="text"
                        value={token}
                        onChange={(e) => setToken(e.target.value)}
                        placeholder="Paste reset token from your link"
                        className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/50 focus:bg-white rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono"
                      />
                    </div>
                  )}

                  {/* New Password */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min. 8 characters"
                        autoComplete="new-password"
                        className="w-full px-3.5 py-2.5 pr-10 border border-slate-200 bg-slate-50/50 focus:bg-white rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors"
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
                    {password.length > 0 && (
                      <div className="mt-2">
                        <div className="flex gap-1 mb-1">
                          {[1, 2, 3, 4].map((i) => (
                            <div
                              key={i}
                              className={`h-1 flex-1 rounded-full transition-colors ${
                                i <= strength.score ? strength.color : 'bg-slate-200'
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Strength:{' '}
                          <span
                            className={`font-medium ${
                              strength.score <= 1
                                ? 'text-rose-600'
                                : strength.score === 2
                                ? 'text-amber-600'
                                : strength.score === 3
                                ? 'text-indigo-600'
                                : 'text-emerald-600'
                            }`}
                          >
                            {strength.label}
                          </span>
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirm ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your new password"
                        autoComplete="new-password"
                        className="w-full px-3.5 py-2.5 pr-10 border border-slate-200 bg-slate-50/50 focus:bg-white rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        tabIndex={-1}
                        aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                      >
                        {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-indigo-600 text-white py-2.5 px-4 rounded-xl text-xs sm:text-sm font-medium shadow-xs transition-colors disabled:opacity-50 cursor-pointer mt-2"
                  >
                    <span>{loading ? 'Updating password...' : 'Update Password'}</span>
                    {!loading && <ArrowRight size={15} />}
                  </button>
                </form>

                <p className="text-xs text-slate-500 text-center mt-6 pt-5 border-t border-slate-100">
                  Remembered your password?{' '}
                  <Link to="/login" className="text-indigo-600 hover:text-indigo-700 hover:underline font-medium">
                    Sign in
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
