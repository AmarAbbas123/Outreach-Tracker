import { NavLink, Link } from 'react-router-dom'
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
  type LucideIcon,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import api from '../../api/client'
import { useAuth } from '../../context/AuthContext'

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
}

export default function Sidebar({ isMobile, onClose }: SidebarProps) {
  const { user } = useAuth()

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
  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase()
    : 'U'

  return (
    <aside
      className={`bg-white border-r border-slate-200/80 flex flex-col h-full shadow-[1px_0_4px_rgba(0,0,0,0.02)] ${
        isMobile ? 'w-full' : 'w-64 shrink-0'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 sm:px-5 border-b border-slate-200/70 shrink-0">
        <Link
          to="/app/dashboard"
          onClick={() => {
            if (isMobile && onClose) onClose()
          }}
          className="flex items-center gap-3 group min-w-0"
        >
          <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/20 group-hover:scale-105 transition-transform duration-200 shrink-0">
            <Link2 size={17} className="transition-transform group-hover:rotate-12" />
            <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-white" />
          </div>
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
        </Link>

        {isMobile && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 py-4 px-3 overflow-y-auto space-y-5">
        {navSections.map((section) => (
          <div key={section.title}>
            <div className="px-3 mb-1.5 text-[10px] font-medium uppercase tracking-wider text-gray-400">
              {section.title}
            </div>
            <ul className="space-y-0.5">
              {section.items.map(({ to, label, icon: Icon }) => {
                const isTasks = to === '/app/tasks'
                const showBadge = isTasks && urgentTasksCount > 0

                return (
                  <li key={to}>
                    <NavLink
                      to={to}
                      onClick={() => {
                        if (isMobile && onClose) onClose()
                      }}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-3 ${
                          isMobile ? 'py-2.5 text-sm' : 'py-2 text-[13px]'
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
                          <span className="flex-1 truncate">{label}</span>
                          {showBadge && (
                            <span className="bg-rose-50 text-rose-700 text-[10px] font-medium px-1.5 py-0.2 rounded-full min-w-[18px] text-center border border-rose-200">
                              {urgentTasksCount}
                            </span>
                          )}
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

      {/* User & Workspace Profile Card Footer */}
      <div className="p-3 border-t border-slate-200/70 bg-slate-50/50">
        <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white font-medium text-xs flex items-center justify-center shrink-0 shadow-2xs">
              {userInitials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-900 truncate">
                {user?.name || 'My Workspace'}
              </p>
              <p className="text-[10px] text-emerald-600 font-normal flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Active Workspace</span>
              </p>
            </div>
          </div>

          <Link
            to="/app/settings"
            onClick={() => {
              if (isMobile && onClose) onClose()
            }}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            title="Settings"
          >
            <Settings size={15} />
          </Link>
        </div>
      </div>
    </aside>
  )
}
