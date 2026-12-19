import { useState } from 'react'
import {
  Activity,
  ChartNoAxesCombined,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Server,
  ShieldAlert,
  X,
} from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../features/auth/useAuth.js'
import { getApiError } from '../../lib/api.js'

const navigation = [
  { label: 'Overview', to: '/', icon: LayoutDashboard, end: true },
  { label: 'Incidents', to: '/incidents', icon: ShieldAlert },
  { label: 'Services', to: '/services', icon: Server },
  { label: 'Analytics', to: '/analytics', icon: ChartNoAxesCombined },
]

function Sidebar({ close, logoutError, onLogout }) {
  const { user } = useAuth()

  return (
    <aside className="flex h-full flex-col bg-[#101b31] text-slate-300">
      <div className="flex h-[76px] items-center justify-between border-b border-white/[0.07] px-5">
        <NavLink to="/" className="flex items-center gap-3" onClick={close}>
          <span className="grid size-9 place-items-center rounded-xl bg-teal-400 text-[#102137]">
            <Activity size={19} strokeWidth={2.6} />
          </span>
          <span>
            <span className="block text-sm font-semibold tracking-tight text-white">OpsBeacon</span>
            <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">
              Reliability cloud
            </span>
          </span>
        </NavLink>
        {close && (
          <button
            aria-label="Close navigation"
            className="grid size-9 place-items-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            onClick={close}
            type="button"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="px-3 pt-7">
        <p className="px-3 pb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
          Workspace
        </p>
        <nav aria-label="Main navigation" className="space-y-1">
          {navigation.map(({ label, to, icon: Icon, end }) => (
            <NavLink
              key={to}
              end={end}
              onClick={close}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${
                  isActive
                    ? 'bg-white/10 text-white shadow-sm'
                    : 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-100'
                }`
              }
            >
              <Icon size={17} strokeWidth={1.9} />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="mt-auto border-t border-white/[0.07] p-3">
        <div className="mb-2 flex items-center gap-2 rounded-xl px-2.5 py-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#263650] text-xs font-semibold text-teal-200">
            {user?.name?.slice(0, 1).toUpperCase() || 'U'}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-medium text-white">{user?.name}</span>
            <span className="block truncate text-[11px] text-slate-500">{user?.email}</span>
          </span>
          <ChevronDown size={14} className="text-slate-500" />
        </div>
        {logoutError && (
          <p role="alert" className="px-2.5 pb-2 text-xs leading-5 text-rose-300">
            {logoutError}
          </p>
        )}
        <button
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
          onClick={onLogout}
          type="button"
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </aside>
  )
}

export function AppLayout() {
  const location = useLocation()
  const { logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  async function handleLogout() {
    setLogoutError('')
    try {
      await logout()
    } catch (error) {
      setLogoutError(getApiError(error, 'Could not sign out. Please try again.'))
    }
  }

  const title =
    location.pathname.startsWith('/incidents/') && location.pathname !== '/incidents'
      ? 'Incident details'
      : navigation.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
    )?.label || 'Overview'

  return (
    <div className="min-h-screen bg-[#f7f9fc] lg:flex">
      <div className="hidden w-[248px] shrink-0 lg:fixed lg:inset-y-0 lg:block">
        <Sidebar logoutError={logoutError} onLogout={handleLogout} />
      </div>
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close navigation menu"
            className="absolute inset-0 bg-slate-950/45"
            onClick={() => setMenuOpen(false)}
            type="button"
          />
          <div className="relative h-full w-[280px] max-w-[85vw] shadow-2xl">
            <Sidebar
              close={() => setMenuOpen(false)}
              logoutError={logoutError}
              onLogout={handleLogout}
            />
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1 lg:ml-[248px]">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-7 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open navigation menu"
              className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-600 lg:hidden"
              onClick={() => setMenuOpen(true)}
              type="button"
            >
              <Menu size={18} />
            </button>
            <div>
              <p className="text-[11px] font-medium text-slate-400">Workspace / {title}</p>
              <h1 className="mt-0.5 text-base font-semibold tracking-tight text-slate-900">{title}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-500 sm:inline-flex">
              <span className="size-1.5 rounded-full bg-teal-500" />
              Personal workspace
            </span>
          </div>
        </header>
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-10">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
