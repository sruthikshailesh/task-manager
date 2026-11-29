import type { ReactNode } from 'react'

type AuthLayoutProps = {
  title: string
  subtitle?: string
  children: ReactNode
}

export default function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surface px-4 py-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,var(--color-accent-soft),transparent_70%)]"
      />

      <div className="relative mx-auto w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-lg shadow-accent/5 sm:p-8">
        <div className="flex flex-col items-center">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-accent-hover text-white shadow-sm"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M5 13l4 4L19 7" />
            </svg>
          </span>
          <h1 className="mt-3 text-center text-2xl font-semibold text-ink">Task Manager</h1>
        </div>
        <h2 className="mt-6 text-lg font-semibold text-ink">{title}</h2>
        {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
        <div className="mt-5">{children}</div>
      </div>
    </div>
  )
}
