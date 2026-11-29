import type { ReactNode } from 'react'
import RealtimeStatus from './RealtimeStatus'
import type { RealtimeStatusValue } from '../hooks/useTasks'
import type { StatusFilter } from '../lib/taskFilters'

type SidebarProps = {
  userEmail: string
  realtimeStatus: RealtimeStatusValue
  statusFilter: StatusFilter
  onSelectStatus: (status: StatusFilter) => void
  onLogout: () => void
  signingOut: boolean
}

type IconName = 'dashboard' | 'tasks' | 'completed'

// "Tasks" and "Completed" are filter shortcuts, not routes: they reuse setQuery.
const NAV: { label: string; icon: IconName; status: StatusFilter | null }[] = [
  { label: 'Dashboard', icon: 'dashboard', status: null },
  { label: 'Tasks', icon: 'tasks', status: 'all' },
  { label: 'Completed', icon: 'completed', status: 'done' },
]

const ICONS: Record<IconName, ReactNode> = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  tasks: <path d="M4 6h16M4 12h11M4 18h7" />,
  completed: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
}

/** Desktop rail: brand, filter shortcuts, live status and the account footer. */
export default function Sidebar({
  userEmail,
  realtimeStatus,
  statusFilter,
  onSelectStatus,
  onLogout,
  signingOut,
}: SidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col bg-sidebar text-sidebar-ink motion-safe:animate-sidebar-in lg:flex">
      <div className="relative overflow-hidden px-5 pb-4 pt-6">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(ellipse_at_top,var(--color-accent),transparent_70%)] opacity-40" />
        <div className="relative flex items-center gap-2.5">
          <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-white shadow-sm">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
              <path d="M5 13l4 4L19 7" />
            </svg>
          </span>
          <span className="truncate text-base font-semibold text-white">Task Manager</span>
        </div>
      </div>

      <nav className="px-3">
        <ul className="space-y-1">
          {NAV.map((item) => {
            const isCurrent = item.status === null
            const isApplied = item.status !== null && item.status === statusFilter
            const tone = isCurrent
              ? 'border-gold bg-white/10 text-white'
              : isApplied
                ? 'border-gold/60 bg-white/5 text-white'
                : 'border-transparent text-sidebar-muted hover:bg-white/5 hover:text-white'

            return (
              <li key={item.label}>
                <button
                  type="button"
                  onClick={() => item.status && onSelectStatus(item.status)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`flex w-full items-center gap-2.5 rounded-lg border-l-2 px-2.5 py-2 text-sm font-medium motion-safe:transition-colors motion-safe:duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-soft ${tone}`}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0">
                    {ICONS[item.icon]}
                  </svg>
                  <span className="truncate">{item.label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="mt-6 px-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-sidebar-muted">Workspace</p>
        <div className="mt-2 rounded-xl border border-sidebar-line bg-sidebar-soft p-2.5">
          <RealtimeStatus status={realtimeStatus} variant="dark" />
        </div>
      </div>

      <div className="mt-auto border-t border-sidebar-line px-5 py-4">
        <p className="truncate text-xs text-sidebar-muted" title={userEmail}>{userEmail}</p>
        <button
          type="button"
          onClick={onLogout}
          disabled={signingOut}
          className="mt-2 min-h-9 rounded text-sm font-medium text-sidebar-muted motion-safe:transition-colors motion-safe:duration-150 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-soft disabled:cursor-not-allowed disabled:opacity-60"
        >
          {signingOut ? 'Logging out...' : 'Log out'}
        </button>
      </div>
    </aside>
  )
}
