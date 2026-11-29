import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { useAuth } from '../hooks/useAuth'

const inputClasses =
  'mt-1 w-full min-h-11 rounded-lg border border-line bg-white px-3 text-ink outline-none motion-safe:transition-colors motion-safe:duration-150 placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/30 sm:min-h-10'
const labelClasses = 'block text-sm font-semibold text-ink'
const fieldErrorClasses = 'mt-1 text-sm text-danger'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type FieldErrors = {
  email?: string
  password?: string
  confirmPassword?: string
}

export default function SignupPage() {
  const { signUp } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function validate(): FieldErrors {
    const errors: FieldErrors = {}
    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      errors.email = 'Email is required.'
    } else if (!emailPattern.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.'
    }

    if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.'
    }

    if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.'
    }

    return errors
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setSuccessMessage(null)

    const errors = validate()
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      return
    }

    setSubmitting(true)
    const message = await signUp(email.trim(), password)

    if (message) {
      setFormError(message)
      setSubmitting(false)
      return
    }

    // If Supabase created a session, PublicOnlyRoute redirects to /dashboard.
    setSuccessMessage(
      'Account created. Check your email to confirm your account, then log in.',
    )
    setSubmitting(false)
  }

  return (
    <AuthLayout title="Create your account" subtitle="Start organising your tasks.">
      {formError ? <p className="mb-4 text-sm text-danger">{formError}</p> : null}
      {successMessage ? (
        <p className="mb-4 rounded-lg border border-success/30 bg-success-soft px-3 py-2 text-sm text-success">
          {successMessage}
        </p>
      ) : null}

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
            className={inputClasses}
          />
          {fieldErrors.email ? <p className={fieldErrorClasses}>{fieldErrors.email}</p> : null}
        </div>

        <div>
          <label htmlFor="password" className={labelClasses}>
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClasses}
          />
          {fieldErrors.password ? (
            <p className={fieldErrorClasses}>{fieldErrors.password}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="confirmPassword" className={labelClasses}>
            Confirm password
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className={inputClasses}
          />
          {fieldErrors.confirmPassword ? (
            <p className={fieldErrorClasses}>{fieldErrors.confirmPassword}</p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="min-h-11 w-full rounded-lg bg-accent px-4 font-semibold text-white shadow-sm hover:bg-accent-hover motion-safe:transition-colors motion-safe:duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10"
        >
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-medium text-accent underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          Log in
        </Link>
      </p>
    </AuthLayout>
  )
}
