import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, getApiError } from '../../lib/api.js'
import { AuthContext } from './AuthContext.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('checking')
  const [sessionError, setSessionError] = useState('')

  const fetchSession = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me')
      return { user: data.data.user, error: '' }
    } catch (error) {
      if (error.response?.status === 401) {
        return { user: null, error: '' }
      }
      return {
        user: null,
        error: getApiError(error, 'Unable to restore your session. Check your connection and retry.'),
      }
    }
  }, [])

  const applySession = useCallback(({ user: sessionUser, error }) => {
    setUser(sessionUser)
    setSessionError(error)
    setStatus(error ? 'unavailable' : sessionUser ? 'authenticated' : 'anonymous')
  }, [])

  const restoreSession = useCallback(async () => {
    setStatus('checking')
    setSessionError('')
    applySession(await fetchSession())
  }, [applySession, fetchSession])

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null)
      setSessionError('')
      setStatus('anonymous')
    }
    window.addEventListener('opsbeacon:unauthorized', handleUnauthorized)
    fetchSession().then(applySession)
    return () => window.removeEventListener('opsbeacon:unauthorized', handleUnauthorized)
  }, [applySession, fetchSession])

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials)
    setUser(data.data.user)
    setSessionError('')
    setStatus('authenticated')
    return data.data.user
  }, [])

  const register = useCallback(async (details) => {
    const { data } = await api.post('/auth/register', details)
    return data.data
  }, [])

  const logout = useCallback(async () => {
    await api.post('/auth/logout')
    setUser(null)
    setSessionError('')
    setStatus('anonymous')
  }, [])

  const value = useMemo(
    () => ({
      user,
      status,
      loading: status === 'checking',
      sessionError,
      retrySession: restoreSession,
      login,
      register,
      logout,
    }),
    [user, status, sessionError, restoreSession, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
