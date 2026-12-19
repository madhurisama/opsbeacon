import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth.js'

function AuthLoading() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50">
      <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
        <span className="size-5 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
        Restoring your secure session…
      </div>
    </main>
  )
}

function SessionUnavailable({ error, retry }) {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-5">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
        <h1 className="text-lg font-semibold text-slate-900">Session unavailable</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {error || 'We could not check your session. Check your connection and try again.'}
        </p>
        <button
          className="mt-5 rounded-xl bg-[#14223a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1d304d]"
          onClick={retry}
          type="button"
        >
          Retry
        </button>
      </section>
    </main>
  )
}

export function ProtectedRoute() {
  const { user, status, loading, sessionError, retrySession } = useAuth()
  const location = useLocation()

  if (loading) return <AuthLoading />
  if (status === 'unavailable') {
    return <SessionUnavailable error={sessionError} retry={retrySession} />
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

export function PublicRoute() {
  const { user, status, loading, sessionError, retrySession } = useAuth()
  if (loading) return <AuthLoading />
  if (status === 'unavailable') {
    return <SessionUnavailable error={sessionError} retry={retrySession} />
  }
  return user ? <Navigate to="/" replace /> : <Outlet />
}
