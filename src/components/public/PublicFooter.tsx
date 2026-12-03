import { Link } from 'react-router-dom'
import { Link2, ArrowRight, ShieldCheck } from 'lucide-react'

interface FooterLink {
  label: string
  href: string
  badge?: string
}

interface FooterColumn {
  heading: string
  links: FooterLink[]
}

const columns: FooterColumn[] = [
  {
    heading: 'Product',
    links: [
      { label: 'Features', href: '/features' },
      { label: 'Solutions', href: '/solutions' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Changelog', href: '/changelog', badge: 'v2.4' },
    ],
  },
  {
    heading: 'Solutions',
    links: [
      { label: 'SEO Agencies', href: '/solutions' },
      { label: 'SaaS Growth Teams', href: '/solutions' },
      { label: 'Link Builders', href: '/solutions' },
      { label: 'Digital PR', href: '/solutions' },
    ],
  },
  {
    heading: 'Resources',
    links: [
      { label: 'Outreach Playbooks', href: '/resources' },
      { label: 'Email Blueprints', href: '/resources' },
      { label: 'Security & Trust', href: '/security' },
      { label: 'Contact Support', href: '/contact' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'About Us', href: '/about' },
      { label: 'Careers', href: '/about', badge: 'Hiring' },
      { label: 'Privacy & Data', href: '/security' },
      { label: 'Crawling Policy', href: '/security' },
    ],
  },
]

export default function PublicFooter() {
  return (
    <footer className="bg-slate-50/60 text-slate-600 border-t border-slate-200/80 relative">
      <div className="container mx-auto px-4 sm:px-6 max-w-6xl pt-12 sm:pt-16 pb-10 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-x-6 gap-y-10 lg:gap-10 pb-12 border-b border-slate-200/70">
          {/* Brand Column */}
          <div className="col-span-2 md:col-span-4 lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/20 shrink-0">
                <Link2 className="w-4 h-4" />
              </div>
              <span className="font-semibold text-lg text-slate-900 tracking-tight">
                Outreach<span className="text-indigo-600">Tracker</span>
              </span>
            </Link>

            <p className="text-slate-500 text-xs sm:text-sm leading-relaxed max-w-xs">
              Autonomous prospecting, natural-language lead cleaning, and visual pipeline tracking for link-building teams.
            </p>

            {/* Operational pill */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-slate-200/80 text-[11px] text-slate-700 shadow-2xs max-w-full">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="font-medium truncate">All Systems Operational</span>
            </div>

            <div className="pt-1">
              <Link
                to="/signup"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-indigo-600 px-4 py-2 rounded-xl transition-colors shadow-2xs"
              >
                <span>Start Free Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Link Columns */}
          {columns.map((col) => (
            <div key={col.heading} className="space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-900">
                {col.heading}
              </h3>
              <ul className="space-y-2.5 text-xs sm:text-[13px]">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.href}
                      className="text-slate-500 hover:text-indigo-600 transition-colors inline-flex items-center gap-1.5 flex-wrap"
                    >
                      <span>{link.label}</span>
                      {link.badge && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                          {link.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Legal Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2.5 gap-y-1">
            <span>© {new Date().getFullYear()} OutreachTracker Inc.</span>
            <span className="hidden sm:inline text-slate-300">•</span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>SSRF & Rate-Limit Protected</span>
            </span>
          </div>

          <span className="text-slate-400">Built for modern SEO & outreach teams</span>
        </div>
      </div>
    </footer>
  )
}
