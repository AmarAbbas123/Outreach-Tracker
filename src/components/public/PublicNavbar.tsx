import { useState, useEffect } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Link2, Menu, X, Sparkles, ArrowRight } from 'lucide-react'

export default function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!mobileOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [mobileOpen])

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-[13px] font-medium transition-all px-3.5 py-1.5 rounded-full whitespace-nowrap ${
      isActive
        ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/70'
        : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
    }`

  const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-4 py-2.5 rounded-xl text-sm font-medium transition-colors flex items-center justify-between ${
      isActive
        ? 'bg-indigo-50/90 text-indigo-700'
        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
    }`

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-white/90 backdrop-blur-xl border-b border-slate-200/80 shadow-[0_1px_12px_rgba(15,23,42,0.04)]'
          : 'bg-white/75 backdrop-blur-md border-b border-slate-200/50'
      }`}
    >
      <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
        <div className="flex items-center justify-between h-16 lg:h-[72px] gap-3">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-2.5 group min-w-0">
            <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25 group-hover:scale-105 transition-transform duration-200 shrink-0">
              <Link2 className="w-4 h-4 transition-transform group-hover:rotate-12" />
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-white" />
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-semibold text-base sm:text-[17px] text-slate-900 tracking-tight truncate">
                Outreach<span className="text-indigo-600">Tracker</span>
              </span>
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200/60 shrink-0">
                2.0
              </span>
            </div>
          </Link>

          {/* Desktop Center Nav Pill */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-100/80 p-1 rounded-full border border-slate-200/70">
            <NavLink to="/features" className={navLinkClass}>
              Features
            </NavLink>
            <NavLink to="/solutions" className={navLinkClass}>
              Solutions
            </NavLink>
            <NavLink to="/pricing" className={navLinkClass}>
              Pricing
            </NavLink>
            <NavLink to="/resources" className={navLinkClass}>
              Resources
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact
            </NavLink>
          </nav>

          {/* Desktop Auth CTAs */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <Link
              to="/login"
              className="text-slate-600 hover:text-slate-900 font-medium text-[13px] px-3.5 py-2 rounded-xl hover:bg-slate-100/70 transition-colors"
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              className="group inline-flex items-center gap-1.5 bg-slate-900 hover:bg-indigo-600 text-white px-4 py-2 rounded-xl font-medium text-[13px] shadow-xs transition-all duration-200"
            >
              <span>Get started</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          {/* Mobile & Tablet Hamburger */}
          <button
            type="button"
            className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors border border-slate-200/70 shrink-0"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Drawer */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-x-0 top-16 bottom-0 bg-slate-900/25 backdrop-blur-xs z-40 lg:hidden animate-in fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <div className="lg:hidden relative z-50 border-t border-slate-200/80 bg-white px-4 sm:px-6 py-5 space-y-4 shadow-xl max-h-[calc(100dvh-4rem)] overflow-y-auto animate-in fade-in">
            <div className="flex flex-col space-y-1">
              <NavLink to="/features" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
                Features
              </NavLink>
              <NavLink to="/solutions" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
                Solutions
              </NavLink>
              <NavLink to="/pricing" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
                Pricing
              </NavLink>
              <NavLink to="/resources" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
                Resources &amp; Templates
              </NavLink>
              <NavLink to="/changelog" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
                Changelog
              </NavLink>
              <NavLink to="/security" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
                Security
              </NavLink>
              <NavLink to="/about" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
                About
              </NavLink>
              <NavLink to="/contact" onClick={() => setMobileOpen(false)} className={mobileNavLinkClass}>
                Contact
              </NavLink>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full sm:flex-1 text-center py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors text-sm"
              >
                Sign in
              </Link>
              <Link
                to="/signup"
                onClick={() => setMobileOpen(false)}
                className="w-full sm:flex-1 text-center py-2.5 rounded-xl bg-indigo-600 text-white font-medium shadow-xs hover:bg-indigo-700 transition-colors text-sm flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-indigo-200" />
                <span>Start Free Trial</span>
              </Link>
            </div>
          </div>
        </>
      )}
    </header>
  )
}
