import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { apiFetch, clearJwt, setJwt } from '../api/client'

const AuthContext = createContext(null)

function viaFromAuth(auth) {
  if (auth === 'session') return 'session'
  if (auth === 'signed-cookie') return 'cookie'
  if (auth === 'jwt') return 'jwt'
  return null
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [via, setVia] = useState(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const res = await apiFetch('/auth/me')
      if (res.ok) {
        const data = await res.json()
        setUser(data.user)
        setVia(data.via ?? null)
        return true
      }
      setUser(null)
      setVia(null)
      return false
    } catch {
      setUser(null)
      setVia(null)
      return false
    }
  }, [])

  useEffect(() => {
    refresh().finally(() => setLoading(false))
  }, [refresh])

  /** Prefer /auth/me; keep session user if /auth/me fails (cookie edge cases). */
  async function syncAfterLogin(fallbackUser, fallbackVia) {
    setUser(fallbackUser)
    setVia(fallbackVia)
    try {
      const res = await apiFetch('/auth/me')
      if (res.ok) {
        const data = await res.json()
        setUser(data.user)
        setVia(data.via ?? fallbackVia)
      }
    } catch {
      /* keep fallback */
    }
  }

  const register = async (body) => {
    let res
    try {
      res = await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify(body),
      })
    } catch (e) {
      throw e instanceof Error ? e : new Error('Registration request failed')
    }
    if (!res.ok) {
      let message = 'Registration failed'
      try {
        const err = await res.json()
        message = err.error || message
      } catch {
        message = res.status === 500 ? 'Server error — check MySQL is running and schema is applied.' : `HTTP ${res.status}`
      }
      throw new Error(message)
    }
    return res.json()
  }

  const loginSession = async (username, password) => {
    clearJwt()
    let res
    try {
      res = await apiFetch('/auth/login/session', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      })
    } catch (e) {
      throw e instanceof Error ? e : new Error('Login request failed')
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.error || 'Login failed')
    }
    const data = await res.json()
    await syncAfterLogin(data.user, 'session')
  }

  const loginCookie = async (username, password) => {
    clearJwt()
    let res
    try {
      res = await apiFetch('/auth/login/cookie', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      })
    } catch (e) {
      throw e instanceof Error ? e : new Error('Login request failed')
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.error || 'Login failed')
    }
    const data = await res.json()
    await syncAfterLogin(data.user, 'cookie')
  }

  const loginJwt = async (username, password) => {
    clearJwt()
    let res
    try {
      res = await apiFetch('/auth/login/jwt', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      })
    } catch (e) {
      throw e instanceof Error ? e : new Error('Login request failed')
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.error || 'Login failed')
    }
    const data = await res.json()
    setJwt(data.token)
    const v = viaFromAuth(data.auth) || 'jwt'
    await syncAfterLogin(data.user, v)
  }

  const logout = async () => {
    clearJwt()
    try {
      await apiFetch('/auth/logout', { method: 'POST' })
    } catch {
      /* still clear client */
    }
    setUser(null)
    setVia(null)
  }

  const value = {
    user,
    via,
    loading,
    refresh,
    register,
    login: loginJwt,
    loginSession,
    loginCookie,
    loginJwt,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
