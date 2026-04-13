import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { user, loading, register, loginJwt } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!loading && user) {
    return <Navigate to="/" replace />
  }

  async function handleLogin() {
    setError('')
    const u = username.trim()
    if (!u || !password) {
      setError('Enter username and password.')
      return
    }
    setBusy(true)
    try {
      await loginJwt(u, password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  async function handleRegister() {
    setError('')
    const u = username.trim()
    if (!u || !password) {
      setError('Enter username and password.')
      return
    }
    setBusy(true)
    try {
      await register({
        fullname: u,
        username: u,
        password,
        age: null,
        gender: null,
      })
      await loginJwt(u, password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-800 bg-slate-900 p-8 shadow-lg">
        <h1 className="text-center text-2xl font-semibold text-white">Sign in</h1>

        <div className="mt-8 space-y-4">
          <label className="block">
            <span className="text-sm text-slate-400">Username</span>
            <input
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none focus:ring-2 focus:ring-sky-500"
              disabled={busy}
            />
          </label>
          <label className="block">
            <span className="text-sm text-slate-400">Password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none focus:ring-2 focus:ring-sky-500"
              disabled={busy}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleLogin()
              }}
            />
          </label>
        </div>

        <div className="mt-8 flex flex-col gap-3">
          <button
            type="button"
            onClick={handleLogin}
            disabled={busy}
            className="w-full rounded-lg bg-sky-600 py-2.5 font-medium text-white hover:bg-sky-500 disabled:opacity-50"
          >
            {busy ? '…' : 'Log in'}
          </button>
          <button
            type="button"
            onClick={handleRegister}
            disabled={busy}
            className="w-full rounded-lg border border-slate-600 py-2.5 font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
          >
            {busy ? '…' : 'Register'}
          </button>
        </div>

        {error ? <p className="mt-4 text-center text-sm text-red-400">{error}</p> : null}
      </div>
    </div>
  )
}
