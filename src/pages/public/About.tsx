import { Link } from 'react-router-dom'
import { Target, ShieldCheck, Zap, ArrowRight, Users, Sparkles, Briefcase, type LucideIcon } from 'lucide-react'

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

const milestones = [
  {
    year: '2025',
    title: 'Started inside a link-building agency',
    desc: 'Built internally to replace 15+ fragile Google Sheets used to manage client outreach pipelines.',
  },
  {
    year: 'Early 2026',
    title: 'AI Data Cleaning & Lead Finder',
    desc: 'Added natural-language spreadsheet cleaning and polite editorial contact discovery.',
  },
  {
    year: 'Late 2026',
    title: 'OutreachTracker 2.0 Launch',
    desc: 'Introduced multi-client isolated scopes, named prospect lists, and real-time ROI analytics.',
  },
]

const openRoles = [
  { title: 'Full-Stack TypeScript Engineer', team: 'Core Platform', location: 'Remote' },
  { title: 'Product Designer (Light SaaS Systems)', team: 'Design', location: 'Remote' },
  { title: 'Technical SEO & Outreach Specialist', team: 'Customer Success', location: 'Remote' },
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

      {/* ─── Story & Milestones ──────────────────────────────────────────────── */}
      <section className="py-14 sm:py-16 bg-slate-50/70 border-y border-slate-200/70">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200/60 px-2.5 py-1 rounded-full">
              <Sparkles size={12} />
              Our Story
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              Why we built OutreachTracker
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Every outreach team hits the same wall: messy CSVs full of unverified emails, scattered Google Sheets per client, forgotten follow-ups, and no clean way to prove ROI on won backlinks.
            </p>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              We designed OutreachTracker to combine lead discovery, plain-English data cleaning, named prospect lists, and visual pipeline tracking into one fast workspace.
            </p>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {milestones.map((m) => (
              <div
                key={m.year}
                className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-5"
              >
                <span className="font-mono text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-lg shrink-0 w-fit">
                  {m.year}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{m.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{m.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Core Principles ─────────────────────────────────────────────────── */}
      <section className="py-16 sm:py-20">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl space-y-8">
          <div className="text-center max-w-xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight mb-2">
              Principles that guide our product
            </h2>
          </div>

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

      {/* ─── Careers / Open Roles ────────────────────────────────────────────── */}
      <section className="py-14 bg-slate-50/70 border-y border-slate-200/70">
        <div className="container mx-auto px-4 sm:px-6 max-w-4xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200/60 px-2.5 py-0.5 rounded-full mb-2">
                <Users size={11} />
                Careers
              </span>
              <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
                Join our remote team
              </h2>
            </div>
            <Link
              to="/contact"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              <span>Send general application</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="space-y-2.5">
            {openRoles.map((role) => (
              <Link
                key={role.title}
                to="/contact"
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 sm:px-5 rounded-2xl bg-white border border-slate-200/80 hover:border-indigo-200 hover:shadow-2xs transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 flex items-center justify-center shrink-0">
                    <Briefcase size={15} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900 group-hover:text-indigo-600 transition-colors">
                      {role.title}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {role.team} • {role.location}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600">
                  Apply <ArrowRight size={12} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Framed Light CTA ────────────────────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6">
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
