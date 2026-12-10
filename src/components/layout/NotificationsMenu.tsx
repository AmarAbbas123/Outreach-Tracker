import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  X,
  Link2,
  Target,
  Building2,
  Mail,
  CheckSquare,
  AlertTriangle,
  Settings as SettingsIcon,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import api from '../../api/client'

export interface NotificationItem {
  _id: string
  title: string
  message: string
  type: 'create' | 'delete' | 'update' | 'system' | 'alert' | 'info'
  entityType: 'client' | 'campaign' | 'prospect' | 'template' | 'task' | 'link' | 'dataset' | 'system'
  entityId?: string
  link?: string
  isRead: boolean
  createdAt: string
}

interface NotificationsListResponse {
  notifications: NotificationItem[]
  unreadCount: number
}

interface NotificationsMenuProps {
  isOpen: boolean
  onToggle: () => void
  onClose: () => void
}

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return ''
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000))
  if (diffSec < 60) return 'Just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay < 7) return `${diffDay}d ago`
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function getNotificationBadge(item: NotificationItem) {
  if (item.type === 'delete') {
    return {
      icon: Trash2,
      bg: 'bg-rose-50 text-rose-600 border-rose-100',
    }
  }
  switch (item.entityType) {
    case 'link':
      return {
        icon: Link2,
        bg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      }
    case 'campaign':
      return {
        icon: Target,
        bg: 'bg-indigo-50 text-indigo-600 border-indigo-100',
      }
    case 'client':
      return {
        icon: Building2,
        bg: 'bg-violet-50 text-violet-600 border-violet-100',
      }
    case 'prospect':
      return {
        icon: Mail,
        bg: 'bg-amber-50 text-amber-600 border-amber-100',
      }
    case 'task':
      return {
        icon: CheckSquare,
        bg: 'bg-sky-50 text-sky-600 border-sky-100',
      }
    default:
      return {
        icon: Bell,
        bg: 'bg-slate-100 text-slate-600 border-slate-200',
      }
  }
}

export default function NotificationsMenu({ isOpen, onToggle, onClose }: NotificationsMenuProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [filterTab, setFilterTab] = useState<'all' | 'unread'>('all')

  // Poll unread count in the background
  const { data: unreadCount = 0 } = useQuery<number>({
    queryKey: ['notifications-unread-count'],
    queryFn: async () => {
      const res = await api.get('/notifications/unread-count')
      return res.data?.data?.unreadCount ?? 0
    },
    refetchInterval: 20000,
    staleTime: 10000,
  })

  // Surface overdue task reminder banner if tasks are overdue
  const { data: taskCounts } = useQuery<{ overdue?: number; today?: number }>({
    queryKey: ['task-counts'],
    queryFn: async () => {
      const res = await api.get('/tasks/counts')
      return res.data?.data || {}
    },
    refetchInterval: 30000,
    staleTime: 15000,
  })

  // Fetch notification items when the popover is opened
  const {
    data: listData,
    isLoading,
    isError,
    refetch,
  } = useQuery<NotificationsListResponse>({
    queryKey: ['notifications', filterTab],
    queryFn: async () => {
      const res = await api.get(`/notifications?unreadOnly=${filterTab === 'unread'}&limit=25`)
      return {
        notifications: res.data?.data?.notifications || [],
        unreadCount: res.data?.data?.unreadCount ?? 0,
      }
    },
    enabled: isOpen,
  })

  const invalidateNotifications = () => {
    queryClient.invalidateQueries({ queryKey: ['notifications'] })
    queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] })
  }

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.patch(`/notifications/${id}/read`)
      return res.data?.data
    },
    onSuccess: (data) => {
      if (typeof data?.unreadCount === 'number') {
        queryClient.setQueryData(['notifications-unread-count'], data.unreadCount)
      }
      invalidateNotifications()
    },
  })

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/notifications/mark-all-read')
      return res.data?.data
    },
    onSuccess: () => {
      queryClient.setQueryData(['notifications-unread-count'], 0)
      invalidateNotifications()
    },
  })

  const deleteNotificationMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.delete(`/notifications/${id}`)
      return res.data?.data
    },
    onSuccess: (data) => {
      if (typeof data?.unreadCount === 'number') {
        queryClient.setQueryData(['notifications-unread-count'], data.unreadCount)
      }
      invalidateNotifications()
    },
  })

  const clearAllMutation = useMutation({
    mutationFn: async () => {
      const res = await api.delete('/notifications')
      return res.data?.data
    },
    onSuccess: () => {
      queryClient.setQueryData(['notifications-unread-count'], 0)
      invalidateNotifications()
    },
  })

  const notifications = listData?.notifications || []
  const displayUnread = listData?.unreadCount ?? unreadCount
  const overdueCount = taskCounts?.overdue ?? 0

  const handleOpenNotification = (item: NotificationItem) => {
    if (!item.isRead) {
      markReadMutation.mutate(item._id)
    }
    if (item.link) {
      onClose()
      navigate(item.link)
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        className={`p-2 rounded-xl transition-colors relative ${
          isOpen
            ? 'bg-indigo-50 text-indigo-700'
            : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
        }`}
        title="Notifications"
        aria-label="Notifications"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <Bell size={16} />
        {displayUnread > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-indigo-600 text-white text-[9px] font-bold rounded-full ring-2 ring-white flex items-center justify-center leading-none">
            {displayUnread > 9 ? '9+' : displayUnread}
          </span>
        ) : overdueCount > 0 ? (
          <span
            className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-500 rounded-full ring-2 ring-white"
            title={`${overdueCount} overdue task${overdueCount === 1 ? '' : 's'}`}
          />
        ) : null}
      </button>

      {isOpen && (
        <div
          role="region"
          aria-label="Workspace notifications"
          className="fixed left-3 right-3 top-[68px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/60">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold text-slate-900">Notifications</h3>
              {displayUnread > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full">
                  {displayUnread} unread
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {displayUnread > 0 && (
                <button
                  type="button"
                  onClick={() => markAllReadMutation.mutate()}
                  disabled={markAllReadMutation.isPending}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors disabled:opacity-50"
                  title="Mark all as read"
                >
                  <CheckCheck size={12} />
                  <span>Mark all read</span>
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={() => clearAllMutation.mutate()}
                  disabled={clearAllMutation.isPending}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-50"
                  title="Clear all notifications"
                >
                  <Trash2 size={12} />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="px-4 py-2 border-b border-slate-100 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterTab('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                filterTab === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('unread')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                filterTab === 'unread'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Unread {displayUnread > 0 ? `(${displayUnread})` : ''}
            </button>
          </div>

          {/* Overdue Tasks Alert Banner */}
          {overdueCount > 0 && (
            <Link
              to="/app/tasks"
              onClick={onClose}
              className="flex items-center justify-between gap-2 px-4 py-2.5 bg-amber-50/80 hover:bg-amber-50 border-b border-amber-100 text-xs transition-colors"
            >
              <div className="flex items-center gap-2 text-amber-800 min-w-0">
                <AlertTriangle size={14} className="shrink-0 text-amber-600" />
                <span className="truncate font-medium">
                  {overdueCount} overdue follow-up task{overdueCount === 1 ? '' : 's'}
                </span>
              </div>
              <span className="text-[11px] font-semibold text-amber-700 shrink-0">View →</span>
            </Link>
          )}

          {/* List Body */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {isLoading ? (
              <div className="py-10 flex flex-col items-center justify-center gap-2 text-slate-400">
                <Loader2 size={18} className="animate-spin text-indigo-600" />
                <span className="text-xs">Loading notifications…</span>
              </div>
            ) : isError ? (
              <div className="py-8 px-4 text-center space-y-2">
                <p className="text-xs text-slate-500">Unable to load notifications.</p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                >
                  <RefreshCw size={12} />
                  Retry
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-1.5">
                <div className="w-9 h-9 mx-auto rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center">
                  <Bell size={16} />
                </div>
                <p className="text-xs font-medium text-slate-700">
                  {filterTab === 'unread' ? 'No unread notifications' : "You're all caught up"}
                </p>
                <p className="text-[11px] text-slate-400">
                  Activity from campaigns, prospect replies, and won links will appear here.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const badge = getNotificationBadge(item)
                const Icon = badge.icon
                return (
                  <div
                    key={item._id}
                    onClick={() => handleOpenNotification(item)}
                    className={`group px-4 py-3 flex items-start gap-3 transition-colors ${
                      item.link ? 'cursor-pointer' : ''
                    } ${!item.isRead ? 'bg-indigo-50/35 hover:bg-indigo-50/60' : 'hover:bg-slate-50'}`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${badge.bg}`}
                    >
                      <Icon size={14} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900 truncate flex items-center gap-1.5">
                          <span>{item.title}</span>
                          {!item.isRead && (
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" />
                          )}
                        </p>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {formatTimeAgo(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2 leading-relaxed">
                        {item.message}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      {!item.isRead && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            markReadMutation.mutate(item._id)
                          }}
                          className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                          title="Mark as read"
                          aria-label="Mark as read"
                        >
                          <Check size={12} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          deleteNotificationMutation.mutate(item._id)
                        }}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Dismiss"
                        aria-label="Dismiss notification"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-[11px]">
            <Link
              to="/app/settings?tab=notifications"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-slate-500 hover:text-indigo-600 font-medium transition-colors"
            >
              <SettingsIcon size={12} />
              <span>Notification preferences</span>
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 font-medium transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
