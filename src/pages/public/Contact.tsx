import { useState } from 'react'
import { Mail, MessageSquare, Send, CheckCircle2, Clock, ShieldCheck } from 'lucide-react'

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    inquiryType: 'sales',
    message: '',
  })
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setTimeout(() => {
      setSubmitting(false)
      setSubmitted(true)
    }, 500)
  }

  return (
    <div className="bg-white text-slate-800">
      {/* ─── Hero Section ────────────────────────────────────────────────────── */}
      <section className="relative pt-12 pb-10 sm:pt-20 sm:pb-12 text-center overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-55 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_15%,#000_50%,transparent_100%)]"
          style={{
            backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
          aria-hidden="true"
        />

        <div className="container mx-auto px-4 sm:px-6 max-w-3xl relative z-10">
          <span className="inline-block text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200/60 px-3.5 py-1 rounded-full mb-4">
            Contact Support & Sales
          </span>
          <h1 className="text-3xl sm:text-5xl font-semibold text-slate-900 tracking-tight leading-tight mb-4">
            We are here to help
          </h1>
          <p className="text-sm sm:text-lg text-slate-600 max-w-lg mx-auto">
            Questions about agency seats, scraper recipes, or onboarding? Reach out directly.
          </p>
        </div>
      </section>

      {/* ─── Clean Split Contact Card Layout ─────────────────────────────────── */}
      <section className="pb-16 sm:pb-24">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Info Cards (5 cols) */}
            <div className="lg:col-span-5 space-y-4">
              <a
                href="mailto:support@outreachtracker.io"
                className="flex items-start gap-3.5 p-5 rounded-2xl border border-slate-200/80 bg-white hover:border-indigo-200 hover:shadow-xs transition-all group"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                  <Mail size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                    Technical Support
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">support@outreachtracker.io</p>
                </div>
              </a>

              <a
                href="mailto:sales@outreachtracker.io"
                className="flex items-start gap-3.5 p-5 rounded-2xl border border-slate-200/80 bg-white hover:border-indigo-200 hover:shadow-xs transition-all group"
              >
                <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                  <MessageSquare size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 group-hover:text-violet-600 transition-colors">
                    Agency & Custom Plans
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">sales@outreachtracker.io</p>
                </div>
              </a>

              <div className="p-5 rounded-2xl border border-slate-200/80 bg-slate-50/70 space-y-3 text-xs text-slate-600">
                <div className="flex items-center gap-2 text-slate-800 font-medium">
                  <Clock size={14} className="text-indigo-600 shrink-0" />
                  <span>Typical response under 4 business hours</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <ShieldCheck size={14} className="text-emerald-600 shrink-0" />
                  <span>Direct workspace onboarding support included</span>
                </div>
              </div>
            </div>

            {/* Right Interactive Contact Form (7 cols) */}
            <div className="lg:col-span-7 bg-white p-5 sm:p-8 rounded-3xl border border-slate-200/90 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.06)]">
              {submitted ? (
                <div className="p-6 sm:p-8 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-center space-y-3 animate-in fade-in">
                  <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-xs">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-emerald-900">Message Received!</h3>
                  <p className="text-xs text-emerald-800 leading-relaxed max-w-sm mx-auto break-words">
                    Thank you, <strong>{formData.name || 'there'}</strong>. We will reply to{' '}
                    <strong>{formData.email}</strong> shortly.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false)
                        setFormData({ name: '', email: '', inquiryType: 'sales', message: '' })
                      }}
                      className="inline-flex items-center gap-1.5 text-xs text-indigo-700 bg-white border border-emerald-200 px-4 py-2 rounded-xl font-medium hover:bg-emerald-50/50 transition-colors"
                    >
                      Send another message
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Inquiry Topic */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-2">
                      Inquiry Topic
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {[
                        { id: 'sales', label: 'Sales / Agency' },
                        { id: 'support', label: 'Tech Support' },
                        { id: 'other', label: 'General' },
                      ].map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setFormData({ ...formData, inquiryType: t.id })}
                          className={`py-2 px-3 rounded-xl text-xs font-medium border transition-colors text-center ${
                            formData.inquiryType === t.id
                              ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-2xs'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Name & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Your Name
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Jane Doe"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50 focus:bg-white transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="jane@company.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50 focus:bg-white transition-colors"
                      />
                    </div>
                  </div>

                  {/* Message */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Message
                    </label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Tell us what you'd like to ask or achieve..."
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50 focus:bg-white resize-none transition-colors"
                    />
                  </div>

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-indigo-600 text-white py-2.5 px-4 rounded-xl font-medium text-xs shadow-xs transition-colors disabled:opacity-60"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
