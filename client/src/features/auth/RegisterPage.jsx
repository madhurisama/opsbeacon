import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from './AuthPages.jsx'
import { useAuth } from './useAuth.js'
import { getApiError } from '../../lib/api.js'

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (password !== confirmation) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      const result = await register({ name, email, password })
      navigate('/login', {
        replace: true,
        state: { email, notice: result.message },
      })
    } catch (requestError) {
      setError(getApiError(requestError, 'We could not create your account. Please retry.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      description="Start organizing services and incident response in one place."
      footer={
        <p className="text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link className="font-semibold text-teal-700 hover:text-teal-800" to="/login">
            Sign in
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        {error && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </p>
        )}
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Full name</span>
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm shadow-sm placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
            autoComplete="name"
            maxLength={100}
            minLength={1}
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Email address</span>
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm shadow-sm placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
            type="email"
            autoComplete="email"
            onChange={(event) => setEmail(event.target.value)}
            required
            value={email}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Password</span>
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm shadow-sm placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            onChange={(event) => setPassword(event.target.value)}
            required
            value={password}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Confirm password</span>
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm shadow-sm placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
            type="password"
            autoComplete="new-password"
            onChange={(event) => setConfirmation(event.target.value)}
            required
            value={confirmation}
          />
        </label>
        <button
          className="flex w-full items-center justify-center rounded-xl bg-[#14223a] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1d304d] disabled:cursor-not-allowed disabled:opacity-60"
          disabled={submitting}
          type="submit"
        >
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
        <p className="text-center text-xs leading-5 text-slate-400">
          Registration completes before sign-in. We’ll take you to the login page next.
        </p>
      </form>
    </AuthLayout>
  )
}
