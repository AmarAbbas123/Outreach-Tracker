import { Link } from 'react-router-dom'
import { Target, ShieldCheck, Zap, ArrowRight, type LucideIcon } from 'lucide-react'

interface Principle {
  icon: LucideIcon
  iconStyle: string
  title: string
  description: string
}

const principles: Principle[] = [
  {
    icon: Target,
    iconStyle: 'bg-indigo-50 border-indigo-100 text-indigo-600',
    title: 'Precision Over Spam',
    description:
      'High-conversion outreach starts with verified decision-makers and relevant editorial sites—never unpersonalized blasts.',
  },
  {
    icon: Zap,
    iconStyle: 'bg-amber-50 border-amber-100 text-amber-600',
    title: 'Zero Spreadsheet Friction',
    description:
      'Stop copy-pasting between scrapers and CSVs. One workspace unifies discovery, AI cleaning, and pipeline tracking.',
  },
  {
    icon: ShieldCheck,
    iconStyle: 'bg-emerald-50 border-emerald-100 text-emerald-600',
    title: 'Ethical & Polite Crawling',
    description:
      'We respect robots.txt rules, enforce SSRF protections, and honor rate limits so your outreach stays reliable.',
  },
]

const highlights = [
  { value: '1,200+', label: 'Link-building teams' },
  { value: '99.4%', label: 'Contact accuracy' },
  { value: '24/7', label: 'Backlink monitoring' },
]

export default function About() {
  return (
    <div className="bg-white text-slate-800">
      {/* ─── Hero Section ────────────────────────────────────────────────────── */}
      <section className="relative pt-12 pb-10 sm:pt-20 sm:pb-14 text-center overflow-hidden">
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
            About OutreachTracker
          </span>
          <h1 className="text-3xl sm:text-5xl font-semibold text-slate-900 tracking-tight leading-tight mb-4">
            Building a calmer way to win backlinks
          </h1>
          <p className="text-sm sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto mb-8">
            OutreachTracker helps SEO directors, agencies, and growth teams run structured outreach without disconnected spreadsheets.
          </p>

          {/* Compact Proof Strip */}
          <div className="grid grid-cols-3 gap-3 sm:gap-5 max-w-xl mx-auto">
            {highlights.map((h) => (
              <div
                key={h.label}
                className="rounded-2xl bg-slate-50/90 border border-slate-200/80 py-3.5 px-2 sm:px-4"
              >
                <p className="text-lg sm:text-2xl font-medium text-slate-900 tracking-tight">{h.value}</p>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">{h.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Core Principles ─────────────────────────────────────────────────── */}
      <section className="pb-16 sm:pb-20 pt-2">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {principles.map(({ icon: Icon, iconStyle, title, description }) => (
              <div
                key={title}
                className="p-6 rounded-2xl border border-slate-200/80 bg-white hover:border-indigo-200 hover:shadow-sm transition-all space-y-3"
              >
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${iconStyle}`}>
                  <Icon size={18} />
                </div>
                <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Framed Light CTA ────────────────────────────────────────────────── */}
      <section className="pb-16 sm:pb-20 px-4 sm:px-6">
        <div className="container mx-auto max-w-5xl">
          <div className="rounded-3xl border border-indigo-200/70 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/60 px-6 py-12 sm:px-12 sm:py-14 text-center space-y-4">
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              Ready to upgrade your outreach workflow?
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
              Join over 1,200 link acquisition specialists discovering verified prospects daily.
            </p>
            <div className="pt-2">
              <Link
                to="/signup"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-indigo-600 text-white px-7 py-3 rounded-xl font-medium text-sm shadow-xs transition-colors"
              >
                <span>Get Started Free</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
