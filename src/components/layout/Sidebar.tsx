import { NavLink, Link, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Target,
  Globe,
  KanbanSquare,
  Mail,
  CheckSquare,
  Link2,
  BarChart3,
  Settings,
  X,
  ChevronsLeft,
  ChevronsRight,
  Moon,
  Sun,
  LogOut,
  type LucideIcon,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import api from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

interface NavSection {
  title: string
  items: NavItem[]
}

const navSections: NavSection[] = [
  {
    title: 'Overview',
    items: [
      { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/app/clients', label: 'Clients', icon: Users },
      { to: '/app/campaigns', label: 'Campaigns', icon: Target },
    ],
  },
  {
    title: 'Outreach & Pipeline',
    items: [
      { to: '/app/prospects', label: 'Prospects', icon: Globe },
      { to: '/app/pipeline', label: 'Pipeline Board', icon: KanbanSquare },
      { to: '/app/templates', label: 'Email Templates', icon: Mail },
      { to: '/app/tasks', label: 'Tasks & Follow-ups', icon: CheckSquare },
      { to: '/app/links', label: 'Won Backlinks', icon: Link2 },
    ],
  },
  {
    title: 'Analytics & Admin',
    items: [
      { to: '/app/reports', label: 'ROI Reports', icon: BarChart3 },
      { to: '/app/settings', label: 'Settings', icon: Settings },
    ],
  },
]

interface SidebarProps {
  isMobile?: boolean
  onClose?: () => void
  collapsed?: boolean
  onToggleCollapse?: () => void
}

export default function Sidebar({
  isMobile,
  onClose,
  collapsed = false,
  onToggleCollapse,
}: SidebarProps) {
  const { logout } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const isCollapsed = !isMobile && collapsed

  const handleLogout = async () => {
    if (isMobile && onClose) onClose()
    await logout()
    navigate('/login')
  }

  // Fetch live task counts for the sidebar badge
  const { data: taskCountsData } = useQuery({
    queryKey: ['task-counts'],
    queryFn: async () => {
      const res = await api.get('/tasks/counts')
      return res.data?.data
    },
    refetchInterval: 20000,
  })

  const urgentTasksCount = taskCountsData?.urgentTotal || 0

  return (
    <aside
      className={`bg-white border-r border-slate-200/80 flex flex-col h-full shadow-[1px_0_4px_rgba(0,0,0,0.02)] transition-[width] duration-200 ease-out ${
        isMobile ? 'w-full' : isCollapsed ? 'w-[72px] shrink-0' : 'w-64 shrink-0'
      }`}
    >
      {/* Brand Header */}
      <div
        className={`h-16 flex items-center border-b border-slate-200/70 shrink-0 ${
          isCollapsed ? 'justify-center px-2' : 'justify-between px-4 sm:px-5'
        }`}
      >
        <Link
          to="/app/dashboard"
          onClick={() => {
            if (isMobile && onClose) onClose()
          }}
          className={`flex items-center group min-w-0 ${isCollapsed ? 'justify-center' : 'gap-3'}`}
          title={isCollapsed ? 'OutreachTracker' : undefined}
        >
          <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/20 group-hover:scale-105 transition-transform duration-200 shrink-0">
            <Link2 size={17} className="transition-transform group-hover:rotate-12" />
            <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-white" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-900 text-sm tracking-tight leading-none truncate">
                  Outreach<span className="text-indigo-600">Tracker</span>
                </span>
                <span className="text-[9px] font-medium uppercase tracking-wider px-1.5 py-0.2 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200/60 shrink-0">
                  2.0
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-normal tracking-tight mt-0.5 truncate">
                Autonomous Link Engine
              </span>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        ) : !isCollapsed && onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <ChevronsLeft size={16} />
          </button>
        ) : null}
      </div>

      {/* Navigation Sections */}
      <nav className={`flex-1 py-3 overflow-y-auto ${isCollapsed ? 'px-2 space-y-2.5' : 'px-3 space-y-3.5'}`}>
        {navSections.map((section, sectionIndex) => (
          <div key={section.title}>
            {!isCollapsed ? (
              <div className="px-3 mb-1.5 text-[10px] font-medium uppercase tracking-wider text-gray-400">
                {section.title}
              </div>
            ) : sectionIndex > 0 ? (
              <div className="mx-2 mb-2 border-t border-slate-100" />
            ) : null}
            <ul className="space-y-0.5">
              {section.items.map(({ to, label, icon: Icon }) => {
                const isTasks = to === '/app/tasks'
                const showBadge = isTasks && urgentTasksCount > 0

                return (
                  <li key={to}>
                    <NavLink
                      to={to}
                      title={isCollapsed ? (showBadge ? `${label} (${urgentTasksCount})` : label) : undefined}
                      aria-label={isCollapsed ? label : undefined}
                      onClick={() => {
                        if (isMobile && onClose) onClose()
                      }}
                      className={({ isActive }) =>
                        `relative flex items-center ${
                          isCollapsed ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-3'
                        } ${
                          isMobile ? 'py-2.5 text-sm' : !isCollapsed ? 'py-2 text-[13px]' : ''
                        } rounded-xl font-medium transition-all group ${
                          isActive
                            ? 'bg-indigo-50/80 text-indigo-700 ring-1 ring-indigo-200/60 shadow-2xs'
                            : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            size={16}
                            className={`transition-colors shrink-0 ${
                              isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-indigo-600'
                            }`}
                          />
                          {!isCollapsed && <span className="flex-1 truncate">{label}</span>}
                          {showBadge &&
                            (isCollapsed ? (
                              <span className="absolute top-1 right-1.5 min-w-[15px] h-[15px] px-1 bg-rose-500 text-white text-[9px] font-semibold rounded-full ring-2 ring-white flex items-center justify-center leading-none">
                                {urgentTasksCount > 9 ? '9+' : urgentTasksCount}
                              </span>
                            ) : (
                              <span className="bg-rose-50 text-rose-700 text-[10px] font-medium px-1.5 py-0.2 rounded-full min-w-[18px] text-center border border-rose-200">
                                {urgentTasksCount}
                              </span>
                            ))}
                        </>
                      )}
                    </NavLink>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Expand button when collapsed on desktop */}
      {isCollapsed && onToggleCollapse && (
        <div className="px-2 pb-2 flex justify-center">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="w-full flex items-center justify-center py-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50/60 rounded-xl transition-colors"
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <ChevronsRight size={16} />
          </button>
        </div>
      )}

      {/* Theme Switch & Logout Footer */}
      <div className={`border-t border-slate-200/70 bg-slate-50/50 shrink-0 ${isCollapsed ? 'p-2 space-y-1.5' : 'p-3 space-y-2'}`}>
        {isCollapsed ? (
          <>
            <button
              type="button"
              onClick={toggleTheme}
              role="switch"
              aria-checked={isDark}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Dark Mode: ON (Switch to Light)' : 'Dark Mode: OFF (Switch to Dark)'}
              className="w-full flex items-center justify-center p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {isDark ? <Sun size={17} className="text-amber-400" /> : <Moon size={17} />}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              data-theme-preserve
              aria-label="Logout"
              title="Logout"
              className="w-full flex items-center justify-center p-2.5 rounded-xl bg-white border border-slate-200/80 text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:bg-slate-800/80 dark:border-slate-700/80 dark:text-slate-300 dark:hover:bg-rose-500/15 dark:hover:text-rose-300 dark:hover:border-rose-500/40 transition-colors shadow-2xs cursor-pointer"
            >
              <LogOut size={16} />
            </button>
          </>
        ) : (
          <>
            {/* Dark / Light Mode Toggle Row */}
            <button
              type="button"
              onClick={toggleTheme}
              role="switch"
              aria-checked={isDark}
              aria-label="Toggle dark mode"
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-slate-100/80 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5 text-[13px] font-medium text-slate-600">
                {isDark ? (
                  <Sun size={16} className="text-amber-400 shrink-0" />
                ) : (
                  <Moon size={16} className="text-indigo-600 shrink-0" />
                )}
                <span>Dark Mode</span>
              </span>

              <span
                data-theme-preserve
                className={`inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold border transition-colors ${
                  isDark
                    ? 'bg-indigo-600 border-indigo-500 text-white'
                    : 'bg-slate-200/90 border-slate-300/80 text-slate-600'
                }`}
              >
                {!isDark && (
                  <>
                    <span className="w-3.5 h-3.5 rounded-full bg-white shadow-2xs" />
                    <span className="pr-0.5 leading-none">OFF</span>
                  </>
                )}
                {isDark && (
                  <>
                    <span className="pl-0.5 leading-none">ON</span>
                    <span className="w-3.5 h-3.5 rounded-full bg-white shadow-2xs" />
                  </>
                )}
              </span>
            </button>

            {/* Full-Width Logout Button */}
            <button
              type="button"
              onClick={handleLogout}
              data-theme-preserve
              className="w-full flex items-center justify-start gap-2.5 px-3 py-2 rounded-xl bg-white border border-slate-200/80 text-slate-700 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:bg-slate-800/80 dark:border-slate-700/80 dark:text-slate-200 dark:hover:bg-rose-500/15 dark:hover:text-rose-300 dark:hover:border-rose-500/40 text-[13px] font-medium transition-colors shadow-2xs cursor-pointer"
            >
              <LogOut size={16} className="shrink-0" />
              <span>Logout</span>
            </button>
          </>
        )}
      </div>
    </aside>
  )
}
