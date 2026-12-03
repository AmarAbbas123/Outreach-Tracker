import { Link } from 'react-router-dom'
import { ShieldCheck, Lock, Server, FileCheck2, EyeOff, RefreshCw, ArrowRight } from 'lucide-react'

const securityPillars = [
  {
    icon: Lock,
    iconStyle: 'bg-indigo-50 border-indigo-100 text-indigo-600',
    title: 'Strict Workspace Isolation',
    description:
      'Every client, campaign, prospect list, and cleaned dataset is scoped by authenticated Workspace IDs so data never crosses tenant boundaries.',
  },
  {
    icon: ShieldCheck,
    iconStyle: 'bg-emerald-50 border-emerald-100 text-emerald-600',
    title: 'SSRF & Private IP Protection',
    description:
      'Autonomous web scraping validates target URLs against private IPv4/IPv6 ranges, localhost, and cloud metadata endpoints before any request runs.',
  },
  {
    icon: FileCheck2,
    iconStyle: 'bg-sky-50 border-sky-100 text-sky-600',
    title: 'Polite Crawling & robots.txt',
    description:
      'Our crawler respects robots.txt directives, enforces per-domain rate limits, and caps concurrency to avoid burdening target publisher sites.',
  },
  {
    icon: RefreshCw,
    iconStyle: 'bg-violet-50 border-violet-100 text-violet-600',
    title: 'JWT Access & Refresh Security',
    description:
      'Authentication uses short-lived signed access tokens paired with rotating refresh tokens and password hashing with strong cryptographic salts.',
  },
  {
    icon: Server,
    iconStyle: 'bg-amber-50 border-amber-100 text-amber-600',
    title: 'API Rate Limiting & Validation',
    description:
      'All API endpoints validate payloads strictly with Zod schemas and apply tiered rate limits to prevent abuse and protect platform uptime.',
  },
  {
    icon: EyeOff,
    iconStyle: 'bg-slate-100 border-slate-200 text-slate-700',
    title: 'Your Data Stays Yours',
    description:
      'We never share, resell, or cross-pool your prospect lists or verified editorial contacts with other OutreachTracker workspaces. Export CSV anytime.',
  },
]

export default function Security() {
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

        <div className="container mx-auto px-4 sm:px-6 max-w-4xl relative z-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-3.5 py-1 rounded-full mb-4">
            <ShieldCheck size={13} />
            Trust, Security & Compliance
          </span>
          <h1 className="text-3xl sm:text-5xl font-semibold text-slate-900 tracking-tight leading-tight mb-4">
            Built for secure, ethical outreach
          </h1>
          <p className="text-sm sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Your prospect databases, client retainers, and outreach analytics are protected by defense-in-depth engineering and strict data isolation.
          </p>
        </div>
      </section>

      {/* ─── 6 Security Pillars ──────────────────────────────────────────────── */}
      <section className="pb-16 sm:pb-20">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {securityPillars.map(({ icon: Icon, iconStyle, title, description }) => (
              <div
                key={title}
                className="p-6 rounded-2xl border border-slate-200/80 bg-white hover:border-indigo-200 transition-all space-y-3"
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

      {/* ─── Privacy & Crawling Summary Cards ────────────────────────────────── */}
      <section className="py-14 sm:py-16 bg-slate-50/70 border-y border-slate-200/70">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 sm:p-7 rounded-2xl bg-white border border-slate-200/80 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">Privacy & Data Ownership</h2>
            <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
              Every uploaded CSV list, custom prospect tag, email template, and client record belongs strictly to your workspace. You can delete individual prospects, clear datasets, or export clean spreadsheets at any time.
            </p>
          </div>
          <div className="p-6 sm:p-7 rounded-2xl bg-white border border-slate-200/80 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">Responsible Lead Discovery</h2>
            <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
              OutreachTracker&apos;s autonomous scraper only processes publicly accessible business contact and editorial pages. Domains flagged in your workspace blacklist or restricted by robots.txt are automatically skipped.
            </p>
          </div>
        </div>
      </section>

      {/* ─── CTA Banner ──────────────────────────────────────────────────────── */}
      <section className="py-14 sm:py-16 px-4 sm:px-6">
        <div className="container mx-auto max-w-4xl text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            Need a security review for your agency?
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
            Reach out to our team for architecture details or custom workspace controls.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              to="/contact"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-medium text-sm transition-colors"
            >
              <span>Contact Security Team</span>
              <ArrowRight size={15} />
            </Link>
            <Link
              to="/signup"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 px-6 py-2.5 rounded-xl font-medium text-sm border border-slate-200 transition-colors"
            >
              <span>Start Free Trial</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
