import { useState } from 'react'
import type { FormEvent } from 'react'
import { iniciarSesion, mensajeErrorAuth } from './auth'

const inputClass =
  'mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white'

export function LoginAdmin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setEnviando(true)
    setError('')
    try {
      await iniciarSesion(email, password)
      // Al iniciar sesión, AdminProductosPage detecta el cambio y muestra el panel.
    } catch (e) {
      setError(mensajeErrorAuth(e))
      setEnviando(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">Panel administrativo</p>
        <h1 className="mt-1 text-2xl font-black text-slate-900 dark:text-white">Iniciar sesión</h1>

        <label className="mt-5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
          Correo
          <input
            className={inputClass}
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <label className="mt-4 block text-sm font-semibold text-slate-700 dark:text-slate-200">
          Contraseña
          <input
            className={inputClass}
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error && <p className="mt-3 text-sm font-semibold text-rose-600">{error}</p>}

        <button
          type="submit"
          disabled={enviando}
          className="mt-5 w-full rounded-2xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow-md hover:brightness-110 disabled:opacity-50"
        >
          {enviando ? 'Ingresando...' : 'Ingresar'}
        </button>
      </form>
    </main>
  )
}
