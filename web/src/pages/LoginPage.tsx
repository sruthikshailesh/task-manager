import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { useAuth } from '../hooks/useAuth'

const inputClasses =
  'mt-1 w-full min-h-11 rounded-lg border border-line bg-white px-3 text-ink outline-none motion-safe:transition motion-safe:duration-150 placeholder:text-muted hover:border-muted/50 focus-visible:border-accent focus-visible:shadow-sm focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:min-h-10'
const labelClasses = 'block text-sm font-semibold text-ink'

export default function LoginPage() {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    const message = await signIn(email.trim(), password)
    if (message) {
      setError(message)
      setSubmitting(false)
    }
    // On success the redirect is handled by PublicOnlyRoute.
  }

  return (
    <AuthLayout title="Log in" subtitle="Sign in to manage your tasks.">
      {error ? <p className="mb-4 text-sm text-danger">{error}</p> : null}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="email" className={labelClasses}>
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            className={inputClasses}
          />
        </div>

        <div>
          <label htmlFor="password" className={labelClasses}>
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            className={inputClasses}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="min-h-11 w-full rounded-lg bg-accent px-4 font-semibold text-white shadow-sm hover:bg-accent-hover motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10"
        >
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        Don&apos;t have an account?{' '}
        <Link
          to="/signup"
          className="font-medium text-accent underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          Sign up
        </Link>
      </p>
    </AuthLayout>
  )
}
