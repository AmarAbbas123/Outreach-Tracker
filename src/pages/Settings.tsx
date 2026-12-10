import React, { useState, useEffect } from 'react'
import {
  User as UserIcon,
  Mail,
  Lock,
  Building2,
  Key,
  Bell,
  Check,
  AlertCircle,
  Save,
  Globe,
  Clock,
  Sparkles,
  ShieldCheck,
  Eye,
  EyeOff,
  Copy,
  Download,
  Trash2,
  ExternalLink,
  Ban,
  Tag,
  Edit2,
  Search,
  Plus,
  X,
  AlertTriangle,
} from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api, { setAccessToken } from '../api/client'
import { useAuth } from '../context/AuthContext'

interface ApiKeysState {
  openai: string
  hunter: string
  googleSerp: string
  webhookUrl: string
}

interface NotificationPrefs {
  emailDigest: boolean
  replyAlerts: boolean
  taskReminders: boolean
  soundEffects: boolean
}

const timezones = [
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'America/New York (EST/EDT - UTC-5/-4)' },
  { value: 'America/Chicago', label: 'America/Chicago (CST/CDT - UTC-6/-5)' },
  { value: 'America/Denver', label: 'America/Denver (MST/MDT - UTC-7/-6)' },
  { value: 'America/Los_Angeles', label: 'America/Los Angeles (PST/PDT - UTC-8/-7)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST - UTC+0/+1)' },
  { value: 'Europe/Paris', label: 'Europe/Paris (CET/CEST - UTC+1/+2)' },
  { value: 'Europe/Berlin', label: 'Europe/Berlin (CET/CEST - UTC+1/+2)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai (GST - UTC+4)' },
  { value: 'Asia/Karachi', label: 'Asia/Karachi (PKT - UTC+5)' },
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST - UTC+5:30)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT - UTC+8)' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (JST - UTC+9)' },
  { value: 'Australia/Sydney', label: 'Australia/Sydney (AEST/AEDT - UTC+10/+11)' },
]

interface BlacklistEntry {
  _id: string
  domain: string
  reason?: string
  createdAt: string
}

interface TagItem {
  tag: string
  count: number
}

export default function Settings() {
  const { user, updateUser, logout } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const queryClient = useQueryClient()

  type SettingsTabId =
    | 'profile'
    | 'outreach'
    | 'blacklist'
    | 'tags'
    | 'security'
    | 'workspace'
    | 'integrations'
    | 'notifications'

  const validTabs: SettingsTabId[] = [
    'profile',
    'outreach',
    'blacklist',
    'tags',
    'security',
    'workspace',
    'integrations',
    'notifications',
  ]

  const tabParam = searchParams.get('tab') as SettingsTabId | null
  const [activeTab, setActiveTab] = useState<SettingsTabId>(
    tabParam && validTabs.includes(tabParam) ? tabParam : 'profile'
  )

  useEffect(() => {
    if (tabParam && validTabs.includes(tabParam)) {
      setActiveTab(tabParam)
    }
  }, [tabParam])

  // Profile Form State
  const [name, setName] = useState(user?.name || '')
  const [email] = useState(user?.email || '')
  const [timezone, setTimezone] = useState(user?.timezone || 'UTC')
  const [followUpDays, setFollowUpDays] = useState<number>(user?.followUpDays || 3)
  const [signature, setSignature] = useState(
    user?.signature ||
      `Best regards,\n${user?.name || 'Your Name'}\nOutreach & Growth Lead\nOutreachTracker.io`
  )

  // Security Form State
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Integrations State (Stored in localStorage)
  const [apiKeys, setApiKeys] = useState<ApiKeysState>(() => {
    try {
      const stored = localStorage.getItem('outreach_api_keys')
      return stored
        ? JSON.parse(stored)
        : { openai: '', hunter: '', googleSerp: '', webhookUrl: '' }
    } catch {
      return { openai: '', hunter: '', googleSerp: '', webhookUrl: '' }
    }
  })

  // Notifications State (Stored in localStorage)
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(() => {
    try {
      const stored = localStorage.getItem('outreach_notif_prefs')
      return stored
        ? JSON.parse(stored)
        : {
            emailDigest: true,
            replyAlerts: true,
            taskReminders: true,
            soundEffects: false,
          }
    } catch {
      return {
        emailDigest: true,
        replyAlerts: true,
        taskReminders: true,
        soundEffects: false,
      }
    }
  })

  // UI States
  const [saving, setSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [apiKeySuccess, setApiKeySuccess] = useState('')

  // Blacklist Tab State
  const [blacklistSearch, setBlacklistSearch] = useState('')
  const [newBlacklistDomain, setNewBlacklistDomain] = useState('')
  const [newBlacklistReason, setNewBlacklistReason] = useState('')

  // Tags Manager State
  const [tagSearch, setTagSearch] = useState('')
  const [editingTag, setEditingTag] = useState<string | null>(null)
  const [renameTagValue, setRenameTagValue] = useState('')
  const [tagToDelete, setTagToDelete] = useState<TagItem | null>(null)

  // Export & Delete Account State
  const [exportEntity, setExportEntity] = useState('all')
  const [exportingFormat, setExportingFormat] = useState<'json' | 'csv' | null>(null)
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteAccountError, setDeleteAccountError] = useState('')

  // Blacklist Queries & Mutations
  const { data: blacklistEntries = [], isLoading: blacklistLoading } = useQuery<BlacklistEntry[]>({
    queryKey: ['settings-blacklist', blacklistSearch],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (blacklistSearch.trim()) params.q = blacklistSearch.trim()
      const res = await api.get('/blacklist', { params })
      return res.data?.data?.blacklist || []
    },
    enabled: activeTab === 'blacklist',
  })

  const addBlacklistMutation = useMutation({
    mutationFn: async (payload: { domain: string; reason: string }) => {
      const res = await api.post('/blacklist', payload)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings-blacklist'] })
      setNewBlacklistDomain('')
      setNewBlacklistReason('')
      setSuccessMsg('Domain added to workspace blacklist.')
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'Failed to blacklist domain.')
    },
  })

  const removeBlacklistMutation = useMutation({
    mutationFn: async (entryId: string) => {
      await api.delete(`/blacklist/${entryId}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings-blacklist'] })
      setSuccessMsg('Domain removed from blacklist.')
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'Failed to remove domain from blacklist.')
    },
  })

  // Tags Queries & Mutations
  const { data: tagsList = [], isLoading: tagsLoading } = useQuery<TagItem[]>({
    queryKey: ['settings-tags'],
    queryFn: async () => {
      const res = await api.get('/settings/tags')
      return res.data?.data?.tags || []
    },
    enabled: activeTab === 'tags',
  })

  const renameTagMutation = useMutation({
    mutationFn: async ({ oldTag, newTag }: { oldTag: string; newTag: string }) => {
      const res = await api.patch('/settings/tags/rename', { oldTag, newTag })
      return res.data
    },
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['settings-tags'] })
      queryClient.invalidateQueries({ queryKey: ['prospects'] })
      queryClient.invalidateQueries({ queryKey: ['pipeline-prospects'] })
      setEditingTag(null)
      setRenameTagValue('')
      setSuccessMsg(`Renamed tag "${vars.oldTag}" to "${vars.newTag}".`)
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'Failed to rename tag.')
    },
  })

  const deleteTagMutation = useMutation({
    mutationFn: async (tag: string) => {
      const res = await api.post('/settings/tags/delete', { tag })
      return res.data
    },
    onSuccess: (_res, tag) => {
      queryClient.invalidateQueries({ queryKey: ['settings-tags'] })
      queryClient.invalidateQueries({ queryKey: ['prospects'] })
      queryClient.invalidateQueries({ queryKey: ['pipeline-prospects'] })
      setTagToDelete(null)
      setSuccessMsg(`Removed tag "${tag}" from all prospects.`)
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'Failed to delete tag.')
    },
  })

  const deleteAccountMutation = useMutation({
    mutationFn: async (password: string) => {
      const res = await api.delete('/settings/account', { data: { password } })
      return res.data
    },
    onSuccess: async () => {
      setAccessToken('')
      try {
        await logout()
      } catch {
        // ignore if already cleared on server
      }
      navigate('/login')
    },
    onError: (err: any) => {
      setDeleteAccountError(
        err.response?.data?.message || 'Failed to delete account. Verify your password.'
      )
    },
  })

  const handleExportWorkspace = async (format: 'json' | 'csv') => {
    try {
      setExportingFormat(format)
      const params: Record<string, string> = { format }
      if (format === 'csv') params.entity = exportEntity
      const res = await api.get('/settings/export', {
        params,
        responseType: 'blob',
      })
      const mime = format === 'json' ? 'application/json' : 'text/csv;charset=utf-8;'
      const blob = new Blob([res.data], { type: mime })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const dateStr = new Date().toISOString().substring(0, 10)
      a.href = url
      a.download =
        format === 'json'
          ? `outreach-workspace-${dateStr}.json`
          : `outreach-workspace-${exportEntity}-${dateStr}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      setSuccessMsg(`Workspace ${format.toUpperCase()} export downloaded.`)
    } catch {
      setErrorMsg(`Failed to export workspace data as ${format.toUpperCase()}.`)
    } finally {
      setExportingFormat(null)
    }
  }

  // Sync state when user object updates
  useEffect(() => {
    if (user) {
      setName(user.name || '')
      setTimezone(user.timezone || 'UTC')
      if (user.followUpDays) setFollowUpDays(user.followUpDays)
      if (user.signature) setSignature(user.signature)
    }
  }, [user])

  // Clear messages after 4 seconds
  useEffect(() => {
    if (successMsg || errorMsg || apiKeySuccess) {
      const timer = setTimeout(() => {
        setSuccessMsg('')
        setErrorMsg('')
        setApiKeySuccess('')
      }, 4000)
      return () => clearTimeout(timer)
    }
  }, [successMsg, errorMsg, apiKeySuccess])

  // Handle Profile / Outreach update
  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setSaving(true)
    setErrorMsg('')
    setSuccessMsg('')

    try {
      const payload: Record<string, any> = {
        name: name.trim(),
        timezone,
        signature: signature.trim(),
        followUpDays: Number(followUpDays),
      }

      const res = await api.put('/auth/me', payload)
      if (res.data?.success) {
        updateUser(res.data.data)
        setSuccessMsg('Profile and preferences updated successfully!')
      } else {
        setErrorMsg(res.data?.message || 'Failed to update profile')
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Error updating profile settings')
    } finally {
      setSaving(false)
    }
  }

  // Handle Password Change
  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newPassword) {
      setErrorMsg('Please enter a new password')
      return
    }
    if (newPassword.length < 8) {
      setErrorMsg('Password must be at least 8 characters')
      return
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match')
      return
    }

    setSaving(true)
    setErrorMsg('')
    setSuccessMsg('')

    try {
      const res = await api.put('/auth/me', { password: newPassword })
      if (res.data?.success) {
        setSuccessMsg('Password updated successfully!')
        setNewPassword('')
        setConfirmPassword('')
      } else {
        setErrorMsg(res.data?.message || 'Failed to update password')
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to change password')
    } finally {
      setSaving(false)
    }
  }

  // Handle Save API Keys
  const handleSaveApiKeys = (e: React.FormEvent) => {
    e.preventDefault()
    localStorage.setItem('outreach_api_keys', JSON.stringify(apiKeys))
    setApiKeySuccess('API keys and integrations saved successfully!')
  }

  // Handle Save Notification Preferences
  const handleToggleNotif = (key: keyof NotificationPrefs) => {
    setNotifPrefs((prev) => {
      const updated = { ...prev, [key]: !prev[key] }
      localStorage.setItem('outreach_notif_prefs', JSON.stringify(updated))
      return updated
    })
  }

  const tabs = [
    { id: 'profile', label: 'Profile & Account', icon: UserIcon },
    { id: 'outreach', label: 'Email & Outreach Defaults', icon: Mail },
    { id: 'blacklist', label: 'Domain Blacklist', icon: Ban },
    { id: 'tags', label: 'Tags Manager', icon: Tag },
    { id: 'security', label: 'Security & Password', icon: Lock },
    { id: 'workspace', label: 'Workspace & Export', icon: Building2 },
    { id: 'integrations', label: 'API Keys & Connectors', icon: Key },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ] as const

  return (
    <div className="space-y-6 max-w-6xl pb-12">
      {/* ─── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Settings &amp; Preferences</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium border border-indigo-200/70">
              Workspace Settings
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your personal profile, email signature, outreach defaults, API keys, and workspace controls.
          </p>
        </div>

        {/* Status Alerts */}
        {successMsg && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium animate-in fade-in">
            <Check size={14} className="text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium animate-in fade-in">
            <AlertCircle size={14} className="text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* ─── Navigation Tabs & Content Layout ──────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Navigation Sidebar Tabs */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-2xl border border-gray-200/80 p-1.5 lg:p-2 shadow-2xs flex lg:flex-col overflow-x-auto no-scrollbar gap-1 lg:space-y-1">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id)
                  setErrorMsg('')
                  setSuccessMsg('')
                }}
                className={`shrink-0 lg:w-full flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-2.5 rounded-xl text-xs font-medium transition-all text-left whitespace-nowrap ${
                  activeTab === id
                    ? 'bg-indigo-50 text-indigo-700 shadow-2xs'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <Icon size={15} className={activeTab === id ? 'text-indigo-600 shrink-0' : 'text-gray-400 shrink-0'} />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          {/* Quick Info Box */}
          <div className="hidden lg:block mt-4 p-4 rounded-2xl bg-gradient-to-br from-indigo-50/50 to-purple-50/40 border border-indigo-100/70 text-xs text-gray-600 space-y-2">
            <div className="flex items-center gap-2 text-indigo-700 font-medium">
              <Sparkles size={14} />
              <span>Autonomous Outreach Engine</span>
            </div>
            <p className="text-[11px] text-gray-500 leading-relaxed">
              Preferences like default follow-up cadence and email signatures automatically populate new pitch campaigns and scheduled tasks.
            </p>
          </div>
        </div>

        {/* Active Tab Panel */}
        <div className="lg:col-span-9">
          {/* ─── Tab 1: Profile & Account ────────────────────────────────────────── */}
          {activeTab === 'profile' && (
            <div className="bg-white rounded-2xl border border-gray-200/80 p-5 sm:p-6 shadow-2xs space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-800">Account Profile</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Update your display name and regional time zone settings.
                </p>
              </div>

              {/* User Avatar & Role Badge */}
              <div className="flex items-center gap-4 pb-6 border-b border-gray-100">
                <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-700 font-medium text-xl flex items-center justify-center shrink-0 shadow-2xs">
                  {name
                    ? name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .substring(0, 2)
                        .toUpperCase()
                    : 'U'}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-medium text-gray-900">{name || 'Your Account'}</h4>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                      {user?.role === 'owner' ? 'Workspace Owner' : 'Team Member'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 font-mono mt-0.5">{email}</p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jane Doe"
                      className="w-full px-3.5 py-2 text-xs border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                      required
                    />
                  </div>

                  {/* Email (Read-only) */}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      disabled
                      className="w-full px-3.5 py-2 text-xs border border-gray-200 rounded-xl bg-gray-50 text-gray-500 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  {/* Timezone */}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center gap-1.5">
                      <Globe size={13} className="text-indigo-600" />
                      <span>Preferred Timezone</span>
                    </label>
                    <select
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white font-medium"
                    >
                      {timezones.map((tz) => (
                        <option key={tz.value} value={tz.value}>
                          {tz.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Role */}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center gap-1.5">
                      <ShieldCheck size={13} className="text-indigo-600" />
                      <span>Permission Level</span>
                    </label>
                    <input
                      type="text"
                      value={user?.role || 'owner'}
                      disabled
                      className="w-full px-3.5 py-2 text-xs border border-gray-200 rounded-xl bg-gray-50 text-gray-500 uppercase font-mono cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-medium rounded-xl shadow-2xs transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <Save size={13} />
                    <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ─── Tab 2: Email & Outreach Defaults ───────────────────────────────── */}
          {activeTab === 'outreach' && (
            <div className="bg-white rounded-2xl border border-gray-200/80 p-5 sm:p-6 shadow-2xs space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-800">Email & Pitch Defaults</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Set default follow-up cadence, signatures, and pitch sequences.
                </p>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-5">
                {/* Follow-up cadence */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center gap-1.5">
                    <Clock size={13} className="text-indigo-600" />
                    <span>Default Follow-up Delay</span>
                  </label>
                  <p className="text-[11px] text-gray-400 mb-2">
                    Number of days to automatically schedule a follow-up task after initial pitch.
                  </p>
                  <div className="flex items-center gap-3">
                    {[2, 3, 5, 7].map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => setFollowUpDays(days)}
                        className={`px-4 py-2 text-xs font-medium rounded-xl border transition-all ${
                          followUpDays === days
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-2xs'
                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {days} Days
                      </button>
                    ))}
                    <div className="flex items-center gap-1 ml-2">
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={followUpDays}
                        onChange={(e) => setFollowUpDays(Number(e.target.value))}
                        className="w-16 px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg text-center font-medium focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      />
                      <span className="text-xs text-gray-500">custom</span>
                    </div>
                  </div>
                </div>

                {/* Email Signature */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Default Email Signature
                  </label>
                  <p className="text-[11px] text-gray-400 mb-2">
                    Appended to pitch templates and outbound emails sent from OutreachTracker.
                  </p>
                  <textarea
                    rows={4}
                    value={signature}
                    onChange={(e) => setSignature(e.target.value)}
                    placeholder="Best regards,..."
                    className="w-full p-3 text-xs font-mono border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white leading-relaxed"
                  />
                </div>

                {/* Live Signature Preview */}
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80">
                  <div className="text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-2">
                    Signature Preview
                  </div>
                  <div className="text-xs text-gray-700 whitespace-pre-wrap font-sans leading-relaxed border-l-2 border-indigo-300 pl-3">
                    {signature || 'No signature configured.'}
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-medium rounded-xl shadow-2xs transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <Save size={13} />
                    <span>{saving ? 'Saving...' : 'Save Outreach Defaults'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ─── Tab 3A: Domain Blacklist ────────────────────────────────────────── */}
          {activeTab === 'blacklist' && (
            <div className="bg-white rounded-2xl border border-gray-200/80 p-5 sm:p-6 shadow-2xs space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                  <Ban size={16} className="text-rose-500" />
                  <span>Workspace Domain Blacklist</span>
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Blocked domains are automatically skipped during CSV imports, Data Cleaning sends, and web scraping.
                </p>
              </div>

              {/* Add Blacklist Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!newBlacklistDomain.trim()) return
                  addBlacklistMutation.mutate({
                    domain: newBlacklistDomain.trim(),
                    reason: newBlacklistReason.trim(),
                  })
                }}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
              >
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Domain or URL <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newBlacklistDomain}
                    onChange={(e) => setNewBlacklistDomain(e.target.value)}
                    placeholder="e.g. spamdomain.com"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Reason (Optional)
                  </label>
                  <input
                    type="text"
                    value={newBlacklistReason}
                    onChange={(e) => setNewBlacklistReason(e.target.value)}
                    placeholder="e.g. Competitor, PBN, Opted out"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={addBlacklistMutation.isPending || !newBlacklistDomain.trim()}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-rose-600 text-white text-xs font-medium rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>{addBlacklistMutation.isPending ? 'Adding...' : 'Block'}</span>
                  </button>
                </div>
              </form>

              {/* Search Blacklist */}
              <div className="flex items-center justify-between gap-3">
                <div className="relative flex-1 max-w-xs">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={blacklistSearch}
                    onChange={(e) => setBlacklistSearch(e.target.value)}
                    placeholder="Filter blacklisted domains..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <span className="text-xs text-slate-500 font-medium">
                  {blacklistEntries.length} blocked {blacklistEntries.length === 1 ? 'domain' : 'domains'}
                </span>
              </div>

              {/* Blacklist Table */}
              {blacklistLoading ? (
                <div className="py-8 text-center text-xs text-slate-400 animate-pulse">
                  Loading blacklist...
                </div>
              ) : blacklistEntries.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                  <Ban size={24} className="text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-700">No domains blacklisted yet</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Add domains above to prevent them from being added or imported.
                  </p>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
                  {blacklistEntries.map((item) => (
                    <div
                      key={item._id}
                      className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 font-mono truncate">{item.domain}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {item.reason || 'No reason specified'} · Added{' '}
                          {new Date(item.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={removeBlacklistMutation.isPending}
                        onClick={() => removeBlacklistMutation.mutate(item._id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
                        title="Remove from blacklist"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── Tab 3B: Tags Manager ───────────────────────────────────────────── */}
          {activeTab === 'tags' && (
            <div className="bg-white rounded-2xl border border-gray-200/80 p-5 sm:p-6 shadow-2xs space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                  <Tag size={16} className="text-indigo-600" />
                  <span>Workspace Tags Manager</span>
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Rename or delete tags across all prospects in your Outreach Database.
                </p>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="relative flex-1 max-w-xs">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={tagSearch}
                    onChange={(e) => setTagSearch(e.target.value)}
                    placeholder="Search tags..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <span className="text-xs text-slate-500 font-medium">
                  {tagsList.length} unique {tagsList.length === 1 ? 'tag' : 'tags'}
                </span>
              </div>

              {tagsLoading ? (
                <div className="py-8 text-center text-xs text-slate-400 animate-pulse">
                  Scanning prospect tags...
                </div>
              ) : (
                (() => {
                  const filteredTags = tagsList.filter((t) =>
                    tagSearch.trim()
                      ? t.tag.toLowerCase().includes(tagSearch.trim().toLowerCase())
                      : true
                  )
                  if (filteredTags.length === 0) {
                    return (
                      <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                        <Tag size={24} className="text-slate-300 mx-auto mb-2" />
                        <p className="text-xs font-semibold text-slate-700">No tags found</p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Add tags to prospects in the Outreach Database to organize and manage them here.
                        </p>
                      </div>
                    )
                  }
                  return (
                    <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
                      {filteredTags.map((t) => {
                        const isEditing = editingTag === t.tag
                        return (
                          <div
                            key={t.tag}
                            className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              {isEditing ? (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault()
                                    if (!renameTagValue.trim() || renameTagValue.trim() === t.tag) {
                                      setEditingTag(null)
                                      return
                                    }
                                    renameTagMutation.mutate({
                                      oldTag: t.tag,
                                      newTag: renameTagValue.trim(),
                                    })
                                  }}
                                  className="flex items-center gap-2 flex-1 max-w-sm"
                                >
                                  <input
                                    type="text"
                                    autoFocus
                                    value={renameTagValue}
                                    onChange={(e) => setRenameTagValue(e.target.value)}
                                    className="flex-1 px-2.5 py-1 border border-indigo-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                                  />
                                  <button
                                    type="submit"
                                    disabled={renameTagMutation.isPending}
                                    className="px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-[11px] font-semibold hover:bg-indigo-700 cursor-pointer"
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingTag(null)}
                                    className="px-2 py-1 border border-slate-200 rounded-lg text-[11px] text-slate-600 hover:bg-slate-100 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </form>
                              ) : (
                                <>
                                  <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-medium">
                                    {t.tag}
                                  </span>
                                  <span className="text-[11px] text-slate-400">
                                    {t.count} {t.count === 1 ? 'prospect' : 'prospects'}
                                  </span>
                                </>
                              )}
                            </div>

                            {!isEditing && (
                              <div className="flex items-center gap-1 self-end sm:self-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingTag(t.tag)
                                    setRenameTagValue(t.tag)
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                                >
                                  <Edit2 size={12} />
                                  <span>Rename</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setTagToDelete(t)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                >
                                  <Trash2 size={12} />
                                  <span>Delete</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )
                })()
              )}
            </div>
          )}

          {/* ─── Tab 3: Security & Password ─────────────────────────────────────── */}
          {activeTab === 'security' && (
            <div className="bg-white rounded-2xl border border-gray-200/80 p-5 sm:p-6 shadow-2xs space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-800">Security & Authentication</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Update your login password and review active workspace sessions.
                </p>
              </div>

              <form onSubmit={handleSavePassword} className="space-y-4 max-w-md">
                {/* New Password */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    New Password (min. 8 characters)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-3.5 pr-10 py-2 text-xs border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full px-3.5 py-2 text-xs border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-medium rounded-xl shadow-2xs transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Lock size={13} />
                  <span>{saving ? 'Updating...' : 'Update Password'}</span>
                </button>
              </form>

              {/* Security Session Info */}
              <div className="pt-4 border-t border-gray-100">
                <h4 className="text-xs font-medium text-gray-800 mb-2">Active Session</h4>
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/80 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <div>
                      <span className="font-medium text-gray-800">Current Web Session</span>
                      <p className="text-[11px] text-gray-400">Authenticated with JWT Bearer Token</p>
                    </div>
                  </div>
                  <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full font-medium">
                    Active
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ─── Tab 4: Workspace & Plan ────────────────────────────────────────── */}
          {activeTab === 'workspace' && (
            <div className="bg-white rounded-2xl border border-gray-200/80 p-5 sm:p-6 shadow-2xs space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-800">Workspace & Subscription</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Workspace scope, team limits, and subscription tier.
                </p>
              </div>

              {/* Plan Card */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-50/70 via-white to-purple-50/50 border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-medium uppercase tracking-wider text-indigo-700 bg-indigo-100/80 px-2 py-0.5 rounded-full">
                    Active Plan
                  </span>
                  <h4 className="text-lg font-semibold text-gray-900 mt-1.5">
                    Growth Outreach Engine
                  </h4>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Unlimited campaigns, automated follow-up cadences, and ROI reporting.
                  </p>
                </div>

                <div className="shrink-0 text-left sm:text-right">
                  <div className="text-2xl font-medium text-indigo-600">$49<span className="text-xs text-gray-400 font-normal">/mo</span></div>
                  <span className="text-[10px] text-emerald-600 font-medium">Active Renewal</span>
                </div>
              </div>

              {/* Quotas & Capacity Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="p-3.5 rounded-xl border border-gray-200/80 bg-gray-50/50">
                  <span className="text-[10px] font-medium text-gray-400 uppercase">Monthly Prospects</span>
                  <p className="text-base font-semibold text-gray-800 mt-0.5">50,000 / mo</p>
                  <p className="text-[10px] text-gray-400">Scraper & CSV import</p>
                </div>
                <div className="p-3.5 rounded-xl border border-gray-200/80 bg-gray-50/50">
                  <span className="text-[10px] font-medium text-gray-400 uppercase">Campaign Slots</span>
                  <p className="text-base font-semibold text-gray-800 mt-0.5">Unlimited</p>
                  <p className="text-[10px] text-gray-400">Active link projects</p>
                </div>
                <div className="p-3.5 rounded-xl border border-gray-200/80 bg-gray-50/50">
                  <span className="text-[10px] font-medium text-gray-400 uppercase">Email Templates</span>
                  <p className="text-base font-semibold text-gray-800 mt-0.5">Unlimited</p>
                  <p className="text-[10px] text-gray-400">Merge variables supported</p>
                </div>
              </div>

              {/* Data Export Action */}
              <div className="pt-4 border-t border-gray-100 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-semibold text-gray-800">Export All Workspace Data</h4>
                    <p className="text-[11px] text-gray-400">
                      Download complete archives of your clients, campaigns, prospects, emails, tasks, won links, and blacklist.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={exportingFormat !== null}
                    onClick={() => handleExportWorkspace('json')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 text-gray-700 text-xs font-semibold hover:bg-gray-50 transition-colors shadow-2xs shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Download size={13} className="text-indigo-600" />
                    <span>{exportingFormat === 'json' ? 'Exporting JSON...' : 'Export Full JSON'}</span>
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-medium text-slate-700">CSV Export Scope:</span>
                    <select
                      value={exportEntity}
                      onChange={(e) => setExportEntity(e.target.value)}
                      className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-xs text-slate-700 font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                    >
                      <option value="all">All Workspace Records</option>
                      <option value="prospects">Prospects Only</option>
                      <option value="links">Won Links Only</option>
                      <option value="campaigns">Campaigns Only</option>
                      <option value="clients">Clients Only</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={exportingFormat !== null}
                    onClick={() => handleExportWorkspace('csv')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold transition-colors shadow-2xs shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Download size={13} />
                    <span>{exportingFormat === 'csv' ? 'Exporting CSV...' : 'Download CSV'}</span>
                  </button>
                </div>
              </div>

              {/* Danger Zone: Delete Account */}
              <div className="pt-4 border-t border-rose-100">
                <div className="p-4 rounded-xl bg-rose-50/50 border border-rose-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h4 className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                      <AlertTriangle size={14} className="text-rose-600" />
                      <span>Danger Zone — Delete Account</span>
                    </h4>
                    <p className="text-[11px] text-rose-700/80 mt-0.5">
                      Permanently delete your user account and all associated workspace data. This action cannot be undone.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDeletePassword('')
                      setDeleteAccountError('')
                      setShowDeleteAccountModal(true)
                    }}
                    className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-colors shrink-0 cursor-pointer"
                  >
                    Delete Account
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ─── Tab 5: API Keys & Connectors ────────────────────────────────────── */}
          {activeTab === 'integrations' && (
            <div className="bg-white rounded-2xl border border-gray-200/80 p-5 sm:p-6 shadow-2xs space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-800">API Keys & External Connectors</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Configure external email finder APIs, AI pitch generators, and webhooks.
                </p>
              </div>

              {apiKeySuccess && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium animate-in fade-in">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>{apiKeySuccess}</span>
                </div>
              )}

              <form onSubmit={handleSaveApiKeys} className="space-y-4">
                {/* OpenAI Key */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center justify-between">
                    <span>OpenAI API Key (Pitch Generator & AI Clean)</span>
                    <span className="text-[10px] text-gray-400 font-normal">Optional</span>
                  </label>
                  <input
                    type="password"
                    value={apiKeys.openai}
                    onChange={(e) => setApiKeys({ ...apiKeys, openai: e.target.value })}
                    placeholder="sk-proj-..."
                    className="w-full px-3.5 py-2 text-xs font-mono border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">
                    Enables autonomous AI pitch personalization and email cleaning tools.
                  </p>
                </div>

                {/* Hunter.io */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center justify-between">
                    <span>Hunter.io API Key (Email Discovery)</span>
                    <span className="text-[10px] text-gray-400 font-normal">Optional</span>
                  </label>
                  <input
                    type="password"
                    value={apiKeys.hunter}
                    onChange={(e) => setApiKeys({ ...apiKeys, hunter: e.target.value })}
                    placeholder="api_key_..."
                    className="w-full px-3.5 py-2 text-xs font-mono border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">
                    Used to discover decision-maker emails directly from prospect domains.
                  </p>
                </div>

                {/* Google Serp Key */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center justify-between">
                    <span>Google Search / SERP API Key</span>
                    <span className="text-[10px] text-gray-400 font-normal">Optional</span>
                  </label>
                  <input
                    type="password"
                    value={apiKeys.googleSerp}
                    onChange={(e) => setApiKeys({ ...apiKeys, googleSerp: e.target.value })}
                    placeholder="serp_api_..."
                    className="w-full px-3.5 py-2 text-xs font-mono border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                  />
                </div>

                {/* Webhook Notifications */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center justify-between">
                    <span>Inbound Webhook Endpoint</span>
                    <span className="text-[10px] text-gray-400 font-normal">Slack / Discord / Zapier</span>
                  </label>
                  <input
                    type="url"
                    value={apiKeys.webhookUrl}
                    onChange={(e) => setApiKeys({ ...apiKeys, webhookUrl: e.target.value })}
                    placeholder="https://hooks.slack.com/services/..."
                    className="w-full px-3.5 py-2 text-xs font-mono border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-medium rounded-xl shadow-2xs transition-colors cursor-pointer"
                  >
                    <Save size={13} />
                    <span>Save API Keys</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ─── Tab 6: Notifications ───────────────────────────────────────────── */}
          {activeTab === 'notifications' && (
            <div className="bg-white rounded-2xl border border-gray-200/80 p-5 sm:p-6 shadow-2xs space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-800">Notification Preferences</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Choose how and when OutreachTracker alerts you about replies and tasks.
                </p>
              </div>

              <div className="divide-y divide-gray-100">
                {/* Email Daily Digest */}
                <div className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-xs font-medium text-gray-800">Daily Morning Briefing</h4>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Receive an executive summary email every morning with today's follow-ups.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleNotif('emailDigest')}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      notifPrefs.emailDigest ? 'bg-indigo-600' : 'bg-gray-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                        notifPrefs.emailDigest ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Instant Reply Alerts */}
                <div className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-xs font-medium text-gray-800">Prospect Reply Alerts</h4>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Get real-time notification alerts when a prospect answers your pitch.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleNotif('replyAlerts')}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      notifPrefs.replyAlerts ? 'bg-indigo-600' : 'bg-gray-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                        notifPrefs.replyAlerts ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Overdue Task Reminders */}
                <div className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-xs font-medium text-gray-800">Overdue Task Warnings</h4>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Highlight missed follow-ups and overdue deadlines with banner badges.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleNotif('taskReminders')}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      notifPrefs.taskReminders ? 'bg-indigo-600' : 'bg-gray-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                        notifPrefs.taskReminders ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Sound Effects */}
                <div className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-xs font-medium text-gray-800">Audio Feedback Chimes</h4>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Play subtle audio cues when marking tasks complete or winning backlink placements.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleNotif('soundEffects')}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      notifPrefs.soundEffects ? 'bg-indigo-600' : 'bg-gray-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                        notifPrefs.soundEffects ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Tag Confirmation Modal */}
      {tagToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setTagToDelete(null)}
          />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Remove Tag Workspace-Wide?</h3>
              <button
                type="button"
                onClick={() => setTagToDelete(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              This will remove the tag <strong>&ldquo;{tagToDelete.tag}&rdquo;</strong> from{' '}
              <strong>{tagToDelete.count}</strong> prospect{tagToDelete.count === 1 ? '' : 's'}. The prospects themselves will not be deleted.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTagToDelete(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteTagMutation.isPending}
                onClick={() => deleteTagMutation.mutate(tagToDelete.tag)}
                className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {deleteTagMutation.isPending ? 'Removing...' : 'Remove Tag'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Account Confirmation Modal */}
      {showDeleteAccountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setShowDeleteAccountModal(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-rose-700 flex items-center gap-2">
                <AlertTriangle size={18} />
                <span>Permanently Delete Account</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowDeleteAccountModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              This will permanently erase your user account and all workspace data (clients, campaigns, prospects, emails, tasks, won links, and blacklist). We recommend exporting a JSON or CSV backup first.
            </p>

            {deleteAccountError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {deleteAccountError}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!deletePassword) return
                deleteAccountMutation.mutate(deletePassword)
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Enter Your Current Password to Confirm
                </label>
                <input
                  type="password"
                  required
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteAccountModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleteAccountMutation.isPending || !deletePassword}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {deleteAccountMutation.isPending ? 'Deleting Account...' : 'Delete Everything'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
