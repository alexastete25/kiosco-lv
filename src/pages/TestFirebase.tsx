import { useEffect, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase.js'

type Status = 'loading' | 'ok' | 'error'

export function TestFirebasePage() {
  const [status, setStatus] = useState<Status>('loading')
  const [detail, setDetail] = useState('Leyendo documento "prueba"...')

  useEffect(() => {
    let cancelled = false

    async function run() {
      try {
        const snapshot = await getDoc(doc(db, 'prueba', 'prueba'))
        if (cancelled) return

        if (snapshot.exists()) {
          setStatus('ok')
          setDetail('Conexión correcta. El documento "prueba" se leyó desde Firestore.')
          return
        }

        setStatus('ok')
        setDetail(
          'Conexión correcta. Firestore respondió, pero el documento "prueba" todavía no existe.',
        )
      } catch (error) {
        if (cancelled) return
        const message = error instanceof Error ? error.message : 'Error desconocido'
        setStatus('error')
        setDetail(`No se pudo conectar con Firestore. ${message}`)
      }
    }

    void run()

    return () => {
      cancelled = true
    }
  }, [])

  const color =
    status === 'ok' ? 'text-emerald-600' : status === 'error' ? 'text-rose-600' : 'text-slate-500'

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6 py-10">
      <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">Temporal</p>
      <h1 className="mt-2 text-2xl font-black text-slate-900 dark:text-white">Test Firebase</h1>
      <p className={`mt-4 text-lg font-bold ${color}`}>
        {status === 'loading' && 'Probando conexión...'}
        {status === 'ok' && 'Conexión correcta'}
        {status === 'error' && 'Conexión fallida'}
      </p>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{detail}</p>
      <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
        VITE_FIREBASE_PROJECT_ID: {String(import.meta.env.VITE_FIREBASE_PROJECT_ID)}
      </p>
    </main>
  )
}
