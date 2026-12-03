import { Link } from 'react-router-dom'
import {
  Globe,
  KanbanSquare,
  Mail,
  BellRing,
  Link2,
  Sparkles,
  ArrowRight,
  type LucideIcon,
} from 'lucide-react'

interface FeatureCard {
  icon: LucideIcon
  tag: string
  iconStyle: string
  title: string
  description: string
}

const coreFeatures: FeatureCard[] = [
  {
    icon: Globe,
    tag: 'Discovery',
    iconStyle: 'bg-sky-50 border-sky-100 text-sky-600',
    title: 'Autonomous Lead Finder',
    description:
      'Scan target sites to extract verified editorial emails, contact pages, and authority metrics.',
  },
  {
    icon: Sparkles,
    tag: 'AI Studio',
    iconStyle: 'bg-violet-50 border-violet-100 text-violet-600',
    title: 'AI Data Cleaning Studio',
    description:
      'Standardize names, split columns, strip generic emails, and deduplicate CSVs using plain English.',
  },
  {
    icon: KanbanSquare,
    tag: 'CRM Board',
    iconStyle: 'bg-indigo-50 border-indigo-100 text-indigo-600',
    title: 'Visual 9-Stage Pipeline',
    description:
      'Drag and drop prospects from initial discovery to live backlinks with full stage tracking.',
  },
  {
    icon: Mail,
    tag: 'Templates',
    iconStyle: 'bg-amber-50 border-amber-100 text-amber-600',
    title: 'Personalized Sequences',
    description:
      'Build reusable pitch templates with dynamic variables ({{name}}, {{domain}}) and live previews.',
  },
  {
    icon: BellRing,
    tag: 'Automation',
    iconStyle: 'bg-orange-50 border-orange-100 text-orange-600',
    title: 'Smart Follow-up Queue',
    description:
      'Never let warm replies slip away. Manage due-today and overdue tasks with one-click snoozing.',
  },
  {
    icon: Link2,
    tag: 'Monitoring',
    iconStyle: 'bg-emerald-50 border-emerald-100 text-emerald-600',
    title: 'Live Link Verification',
    description:
      'Track won backlinks, anchor text, rel attributes, domain ratings, and campaign ROI in real time.',
  },
]

const workflowSteps = [
  { step: '01', label: 'Discover Leads' },
  { step: '02', label: 'Clean with AI' },
  { step: '03', label: 'Pitch & Track' },
  { step: '04', label: 'Verify Links' },
]

export default function Features() {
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
          <span className="inline-block text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200/60 px-3.5 py-1 rounded-full mb-4">
            Product Capabilities
          </span>
          <h1 className="text-3xl sm:text-5xl font-semibold text-slate-900 tracking-tight leading-tight mb-4">
            Engineered for high-conversion outreach
          </h1>
          <p className="text-sm sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed mb-8">
            Replace messy spreadsheets with autonomous prospecting, instant AI list cleaning, and a unified pipeline built for link builders.
          </p>

          {/* Compact 4-step workflow strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-2xl mx-auto">
            {workflowSteps.map((w) => (
              <div
                key={w.step}
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-50/90 border border-slate-200/80 text-xs font-medium text-slate-700"
              >
                <span className="font-mono text-[10px] text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                  {w.step}
                </span>
                <span className="truncate">{w.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Bento Feature Grid ──────────────────────────────────────────────── */}
      <section className="pb-16 sm:pb-20 pt-2">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {coreFeatures.map(({ icon: Icon, tag, iconStyle, title, description }) => (
              <div
                key={title}
                className="p-6 rounded-2xl border border-slate-200/80 bg-white hover:border-indigo-200 hover:shadow-sm transition-all space-y-3.5 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${iconStyle}`}>
                      <Icon size={18} />
                    </div>
                    <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-200/70">
                      {tag}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                  <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">{description}</p>
                </div>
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
              Start closing more backlink opportunities
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
              Launch your workspace free for 14 days. No credit card required.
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
