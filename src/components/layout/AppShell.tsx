import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Bell, Briefcase, CandlestickChart, FileText, FlaskConical, Gauge, Globe, LayoutDashboard,
  LineChart, Newspaper, PanelLeftClose, PanelLeftOpen, Search, Settings, SlidersHorizontal,
  Star, Radar, LogOut, Moon, Sun, Sparkles, type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { api } from '@/lib/api'
import { signedOut, toggleSidebar, useAppDispatch, useAppSelector } from '@/store'
import { Button } from '@/components/ui/primitives'
import SymbolSearch from '@/components/layout/SymbolSearch'
import { LogoMark, Wordmark } from '@/components/ui/Brand'
import { useTheme } from '@/lib/theme'

export const NAV: { to: string; label: string; icon: LucideIcon; group: string }[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, group: 'Market' },
  { to: '/markets', label: 'Markets', icon: Globe, group: 'Market' },
  { to: '/screener', label: 'Stock Screener', icon: SlidersHorizontal, group: 'Market' },
  { to: '/charts', label: 'Advanced Charts', icon: CandlestickChart, group: 'Market' },
  { to: '/research', label: 'Company Research', icon: Search, group: 'Research' },
  { to: '/financials', label: 'Financial Statements', icon: FileText, group: 'Research' },
  { to: '/ai', label: 'AI Research', icon: Sparkles, group: 'Research' },
  { to: '/intelligence', label: 'Market Intelligence', icon: Radar, group: 'Research' },
  { to: '/options', label: 'Options Analytics', icon: Gauge, group: 'Research' },
  { to: '/news', label: 'News & Events', icon: Newspaper, group: 'Research' },
  { to: '/watchlists', label: 'Watchlists', icon: Star, group: 'Trade' },
  { to: '/portfolio', label: 'Portfolio', icon: Briefcase, group: 'Trade' },
  { to: '/paper-trading', label: 'Paper Trading', icon: LineChart, group: 'Trade' },
  { to: '/strategy-lab', label: 'Strategy Lab', icon: FlaskConical, group: 'Trade' },
  { to: '/alerts', label: 'Alerts', icon: Bell, group: 'Account' },
  { to: '/settings', label: 'Settings', icon: Settings, group: 'Account' },
]

export default function AppShell() {
  const user = useAppSelector((s) => s.auth.user)
  const collapsed = useAppSelector((s) => s.ui.sidebarCollapsed)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { theme, toggle } = useTheme()

  // LOGIN TEMPORARILY DISABLED: re-enable these lines (and the Navigate import use) to require sign-in.
  // const ready = useAppSelector((s) => s.auth.ready)
  // if (!ready) return <div className="p-6 text-muted">Loading…</div>
  // if (!user) return <Navigate to="/login" replace />

  const groups = [...new Set(NAV.map((n) => n.group))]

  return (
    <div className="flex h-full">
      <aside className={cn('flex shrink-0 flex-col border-r border-line bg-sidebar transition-[width]', collapsed ? 'w-14' : 'w-56')}>
        <div className="flex h-12 items-center gap-2 border-b border-line px-3">
          <span className="shrink-0"><LogoMark size={26} /></span>
          {!collapsed && <Wordmark className="text-sm" />}
        </div>
        <nav className="flex-1 overflow-y-auto py-2">
          {groups.map((g) => (
            <div key={g} className="mb-2">
              {!collapsed && <div className="px-4 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-widest text-muted">{g}</div>}
              {NAV.filter((n) => n.group === g).map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  title={collapsed ? label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'mx-2 flex items-center gap-3 rounded px-2.5 py-1.5 text-[13px] text-fg-2 transition-colors hover:bg-bg-2 hover:text-cyan',
                      isActive && 'bg-accent/10 font-medium text-accent shadow-[inset_2px_0_0_var(--color-accent),var(--glow-accent)] hover:text-accent',
                    )
                  }
                >
                  <Icon size={17} className="shrink-0" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <button
          onClick={() => dispatch(toggleSidebar())}
          className="flex h-10 items-center justify-center border-t border-line text-muted hover:text-fg"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-topbar px-4">
          <SymbolSearch />
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-fg-2 md:inline-flex">
              <span className="live-dot" /> Live
            </span>
            <button
              onClick={toggle}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="grid h-8 w-8 place-items-center rounded border border-line text-fg-2 transition-colors hover:border-cyan hover:text-cyan"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <span className="hidden text-xs text-muted sm:inline">{user?.email ?? 'Guest'}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await api.logout().catch(() => {})
                dispatch(signedOut())
                navigate('/login')
              }}
            >
              <LogOut size={14} /> Sign out
            </Button>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto p-3">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
