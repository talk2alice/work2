import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch, apiUrl } from '../api/client'
import { useAuth } from '../context/AuthContext'

const initialForm = {
  fullname: '',
  username: '',
  age: '',
  gender: '',
}

function getRecordId(record) {
  return record?.id ?? record?._id ?? record?.userId ?? null
}

function normalizeRecords(payload) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  if (Array.isArray(payload?.users)) return payload.users
  return []
}

export default function StudentsPage() {
  const { user, via, logout } = useAuth()
  const navigate = useNavigate()
  const isAdmin = user?.role === 'admin'

  function canEditOrDelete(record) {
    const id = getRecordId(record)
    if (id == null) return false
    return isAdmin || id === user?.id
  }
  const [form, setForm] = useState(initialForm)
  const [users, setUsers] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  async function fetchUsers() {
    setError('')
    setIsLoading(true)
    try {
      const response = await apiFetch('/users')
      if (response.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      if (!response.ok) {
        throw new Error('Failed to load records.')
      }
      const data = await response.json()
      setUsers(normalizeRecords(data))
    } catch (fetchError) {
      setError(fetchError.message || 'Unable to load users.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
  }

  function resetForm() {
    setForm(initialForm)
    setEditingId(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccessMessage('')
    if (!editingId && !isAdmin) {
      setError('Only administrators can create new records.')
      return
    }
    if (editingId != null && !isAdmin && editingId !== user?.id) {
      setError('You can only update your own record.')
      return
    }
    setIsSubmitting(true)
    const method = editingId ? 'PUT' : 'POST'
    const targetUrl = editingId ? `/user/${editingId}` : '/user'
    try {
      const response = await apiFetch(targetUrl, {
        method,
        body: JSON.stringify(form),
      })
      if (response.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      if (response.status === 403) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err.error || 'Not allowed.')
      }
      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err.error || `Failed to ${editingId ? 'update' : 'create'} record.`)
      }
      await response.json().catch(() => null)
      setSuccessMessage(editingId ? 'Record updated successfully.' : 'Record created successfully.')
      resetForm()
      await fetchUsers()
    } catch (submitError) {
      setError(submitError.message || 'Unable to submit the form.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleEdit(u) {
    if (!canEditOrDelete(u)) {
      setError('You can only edit your own record unless you are an admin.')
      return
    }
    setEditingId(getRecordId(u))
    setForm({
      fullname: u.fullname ?? '',
      username: u.username ?? '',
      age: String(u.age ?? ''),
      gender: u.gender ?? '',
    })
    setError('')
    setSuccessMessage('')
  }

  async function handleDelete(u) {
    if (!canEditOrDelete(u)) {
      setError('You can only delete your own record unless you are an admin.')
      return
    }
    const id = getRecordId(u)
    if (!id) {
      setError('This record cannot be deleted because it has no id.')
      return
    }
    setError('')
    setSuccessMessage('')
    try {
      const response = await apiFetch(`/user/${id}`, { method: 'DELETE' })
      if (response.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      if (response.status === 403) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err.error || 'Not allowed to delete this record.')
      }
      if (!response.ok) {
        throw new Error('Failed to delete record.')
      }
      setSuccessMessage('Record deleted successfully.')
      if (editingId === id) resetForm()
      await fetchUsers()
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete this record.')
    }
  }

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  const viaLabel =
    via === 'session' ? 'Session' : via === 'cookie' ? 'Signed cookie' : via === 'jwt' ? 'JWT' : via ?? '—'

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <header className="flex flex-col gap-4 border-b border-slate-800 pb-8 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-widest text-sky-400">SOS Material</p>
          <h1 className="mt-2 text-3xl font-semibold text-white">Student records</h1>
          <p className="mt-2 max-w-xl text-slate-400">
            <code className="rounded bg-slate-800 px-1">requireAuth</code> + roles: create requires{' '}
            <span className="text-amber-200/90">admin</span>; edit/delete is{' '}
            <span className="text-emerald-200/90">owner or admin</span>. Signed in as{' '}
            <span className="text-white">{user?.username}</span> ({user?.role ?? 'user'}) via{' '}
            <span className="text-sky-300">{viaLabel}</span>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={fetchUsers}
            className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500"
          >
            Log out
          </button>
        </div>
      </header>

      <p className="mt-4 text-xs text-slate-500">
        API base: <code className="text-slate-400">{apiUrl('/health')}</code>
      </p>

      <section className="mt-10 grid gap-8 lg:grid-cols-2">
        <article className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {editingId ? 'Update mode' : isAdmin ? 'New record' : 'Profile'}
          </p>
          <h2 className="mt-1 text-xl font-semibold text-white">
            {editingId ? 'Edit student' : isAdmin ? 'Add student' : 'Your row'}
          </h2>

          {!isAdmin && !editingId ? (
            <p className="mt-6 text-sm text-slate-400">
              Only <strong className="text-amber-200">admins</strong> can add new students. Use <strong>Edit</strong>{' '}
              on your own row to update your details.
            </p>
          ) : null}

          {(isAdmin || editingId != null) && (
          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <label className="block">
              <span className="text-sm text-slate-400">Full name</span>
              <input
                name="fullname"
                value={form.fullname}
                onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none ring-sky-500 focus:ring-2"
                required
              />
            </label>
            <label className="block">
              <span className="text-sm text-slate-400">Username</span>
              <input
                name="username"
                value={form.username}
                onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none ring-sky-500 focus:ring-2"
                required
              />
            </label>
            <label className="block">
              <span className="text-sm text-slate-400">Age</span>
              <input
                name="age"
                type="number"
                min="1"
                value={form.age}
                onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none ring-sky-500 focus:ring-2"
                required
              />
            </label>
            <label className="block">
              <span className="text-sm text-slate-400">Gender</span>
              <input
                name="gender"
                value={form.gender}
                onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none ring-sky-500 focus:ring-2"
                required
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500 disabled:opacity-50"
              >
                {isSubmitting ? 'Saving…' : editingId ? 'Update' : 'Create'}
              </button>
              {editingId ? (
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={isSubmitting}
                  className="rounded-lg border border-slate-600 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
          )}

          {error ? <p className="mt-4 text-sm text-red-400">{error}</p> : null}
          {successMessage ? <p className="mt-4 text-sm text-emerald-400">{successMessage}</p> : null}
        </article>

        <article className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Stored students</p>
              <h2 className="mt-1 text-xl font-semibold text-white">List</h2>
            </div>
            <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-300">{users.length}</span>
          </div>

          {isLoading ? <p className="mt-8 text-slate-500">Loading…</p> : null}

          {!isLoading && !users.length ? (
            <p className="mt-8 text-slate-500">No records yet.</p>
          ) : null}

          {!isLoading && users.length ? (
            <ul className="mt-6 space-y-4">
              {users.map((u, index) => {
                const id = getRecordId(u)
                return (
                  <li
                    key={id ?? `${u.username}-${index}`}
                    className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="font-medium text-white">{u.fullname || 'Unnamed'}</h3>
                        <p className="text-sm text-slate-500">@{u.username || 'user'}</p>
                        <dl className="mt-2 flex flex-wrap gap-4 text-sm text-slate-400">
                          <div>
                            <dt className="text-slate-600">Age</dt>
                            <dd>{u.age ?? '—'}</dd>
                          </div>
                          <div>
                            <dt className="text-slate-600">Gender</dt>
                            <dd>{u.gender ?? '—'}</dd>
                          </div>
                          <div>
                            <dt className="text-slate-600">Id</dt>
                            <dd>{id ?? '—'}</dd>
                          </div>
                          <div>
                            <dt className="text-slate-600">Role</dt>
                            <dd>
                              {u.role === 'admin' ? (
                                <span className="rounded bg-amber-900/40 px-2 py-0.5 text-amber-200">admin</span>
                              ) : (
                                <span className="text-slate-400">user</span>
                              )}
                            </dd>
                          </div>
                        </dl>
                      </div>
                      <div className="flex gap-2">
                        {canEditOrDelete(u) ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleEdit(u)}
                              className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(u)}
                              className="rounded-lg bg-red-900/50 px-3 py-1.5 text-sm text-red-300 hover:bg-red-900"
                            >
                              Delete
                            </button>
                          </>
                        ) : (
                          <span className="text-xs text-slate-600">View only</span>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : null}
        </article>
      </section>
    </main>
  )
}
