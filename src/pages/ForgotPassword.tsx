import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Link2,
  ArrowLeft,
  ArrowRight,
  Mail,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  KeyRound,
  Clock,
  ExternalLink,
} from 'lucide-react'
import api from '../api/client'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState('')
  const [generalError, setGeneralError] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setEmailError('')
    setGeneralError('')

    const trimmed = email.trim()
    if (!trimmed) {
      setEmailError('Email is required.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Enter a valid email address.')
      return
    }

    setLoading(true)
    try {
      const res = await api.post('/auth/forgot-password', { email: trimmed })
      if (res.data?.success) {
        setSubmitted(true)
        if (res.data?.data?.devResetUrl) {
          setDevResetUrl(res.data.data.devResetUrl)
        }
      }
    } catch (err: any) {
      const responseData = err.response?.data
      const msg = !err.response
        ? 'Cannot connect to the API server. Please make sure the backend server is running on port 5000.'
        : typeof responseData === 'string'
        ? responseData
        : responseData?.message ||
          responseData?.errors?.[0]?.message ||
          'Unable to process reset request. Please try again.'
      setGeneralError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh bg-white text-slate-800 relative flex flex-col justify-center p-4 sm:p-6 overflow-x-clip">
      {/* Subtle Dot-Grid & Soft Radial Wash matching Public & Auth Pages */}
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
        {/* Top Back Navigation */}
        <div className="flex items-center justify-between">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 bg-white/90 px-3 py-1.5 rounded-full border border-slate-200/80 shadow-2xs transition-colors"
          >
            <ArrowLeft size={13} />
            <span>Back to sign in</span>
          </Link>

          <Link
            to="/"
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700 hidden sm:inline-flex items-center gap-1"
          >
            <span>Return to website</span>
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
                    Account Recovery
                  </span>
                  <h1 className="text-2xl font-semibold text-slate-900 tracking-tight leading-snug">
                    Reset your workspace password safely
                  </h1>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Enter your registered work email and we&apos;ll generate a secure, time-limited password reset link.
                  </p>
                </div>

                <ul className="space-y-3 text-xs text-slate-600">
                  <li className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-white border border-slate-200/80 text-indigo-600 flex items-center justify-center shrink-0 shadow-2xs">
                      <ShieldCheck size={13} />
                    </span>
                    <span>Cryptographically signed single-use token</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-white border border-slate-200/80 text-amber-600 flex items-center justify-center shrink-0 shadow-2xs">
                      <Clock size={13} />
                    </span>
                    <span>Reset link automatically expires in 30 minutes</span>
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 shadow-2xs space-y-1">
                <p className="text-[11px] font-medium text-slate-800">Workspace data stays safe</p>
                <p className="text-[11px] text-slate-500">
                  Your clients, prospect lists, and won backlinks remain intact during reset.
                </p>
              </div>
            </div>

            {/* Right Recovery Form */}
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
                {submitted ? (
                  <div className="space-y-5 animate-in fade-in">
                    <div className="p-6 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 text-center space-y-3">
                      <div className="w-11 h-11 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-xs">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <h2 className="text-lg font-semibold text-emerald-950">Check your inbox</h2>
                      <p className="text-xs text-emerald-800 leading-relaxed break-words">
                        If an account exists for <strong>{email}</strong>, we&apos;ve sent instructions and a reset link valid for 30 minutes.
                      </p>
                    </div>

                    {devResetUrl && (
                      <div className="p-4 rounded-2xl bg-indigo-50/80 border border-indigo-200/80 space-y-2.5">
                        <p className="text-[11px] font-semibold text-indigo-900">
                          Development Mode — Direct Reset Link
                        </p>
                        <p className="text-[11px] text-indigo-700 leading-relaxed">
                          Since SMTP email delivery isn&apos;t configured locally, use this link directly to set your new password:
                        </p>
                        <Link
                          to={devResetUrl.replace(/^https?:\/\/[^/]+/, '')}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium shadow-2xs transition-colors"
                        >
                          <span>Open Reset Password Page</span>
                          <ExternalLink size={13} />
                        </Link>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setSubmitted(false)
                          setDevResetUrl(null)
                        }}
                        className="text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
                      >
                        Try a different email
                      </button>
                      <Link
                        to="/login"
                        className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 font-medium hover:underline"
                      >
                        <span>Back to Sign in</span>
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <>
                    <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight mb-1">
                      Forgot your password?
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mb-6">
                      Enter the email address associated with your account and we&apos;ll send a reset link.
                    </p>

                    {generalError && (
                      <div className="mb-4 p-3.5 bg-rose-50 border border-rose-200/80 text-rose-700 rounded-xl text-xs flex items-center gap-2 animate-in fade-in">
                        <AlertCircle size={16} className="text-rose-600 shrink-0" />
                        <span>{generalError}</span>
                      </div>
                    )}

                    <form className="space-y-4" onSubmit={handleSubmit} noValidate>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Work Email
                        </label>
                        <div className="relative">
                          <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="email"
                            name="email"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value)
                              if (emailError) setEmailError('')
                              if (generalError) setGeneralError('')
                            }}
                            placeholder="you@company.com"
                            autoComplete="email"
                            className={`w-full pl-10 pr-3.5 py-2.5 border rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors ${
                              emailError
                                ? 'border-rose-400 bg-rose-50/50'
                                : 'border-slate-200 bg-slate-50/50 focus:bg-white'
                            }`}
                          />
                        </div>
                        {emailError && (
                          <p className="flex items-center gap-1 mt-1.5 text-xs text-rose-600">
                            <AlertCircle size={12} /> {emailError}
                          </p>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-indigo-600 text-white py-2.5 px-4 rounded-xl text-xs sm:text-sm font-medium shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <span>{loading ? 'Sending reset link...' : 'Send Reset Link'}</span>
                        {!loading && <ArrowRight size={15} />}
                      </button>
                    </form>

                    <p className="text-xs text-slate-500 text-center mt-6 pt-5 border-t border-slate-100">
                      Remembered your password?{' '}
                      <Link to="/login" className="text-indigo-600 hover:text-indigo-700 hover:underline font-medium">
                        Sign in
                      </Link>
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
