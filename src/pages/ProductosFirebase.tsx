import { useEffect, useState } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase.js'

interface ProductoFirebase {
  id: string
  nombre: unknown
  precio: unknown
}

export function ProductosFirebasePage() {
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading')
  const [message, setMessage] = useState('Leyendo colección "productos"...')
  const [productos, setProductos] = useState<ProductoFirebase[]>([])

  useEffect(() => {
    let cancelled = false

    async function run() {
      try {
        const snapshot = await getDocs(collection(db, 'productos'))
        if (cancelled) return

        const items = snapshot.docs.map((item) => {
          const data = item.data()
          return {
            id: item.id,
            nombre: data.nombre,
            precio: data.precio,
          }
        })

        setProductos(items)
        setStatus('ok')
        setMessage(
          items.length === 0
            ? 'Conexión correcta. La colección "productos" no tiene documentos.'
            : `Conexión correcta. ${items.length} documento(s) en "productos".`,
        )
      } catch (error) {
        if (cancelled) return
        const detail = error instanceof Error ? error.message : 'Error desconocido'
        setStatus('error')
        setMessage(`No se pudo leer la colección "productos". ${detail}`)
      }
    }

    void run()

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <main style={{ maxWidth: 640, margin: '0 auto', padding: 24, fontFamily: 'sans-serif' }}>
      <h1>Productos Firebase</h1>
      <p>{message}</p>
      {status === 'ok' && (
        <ul>
          {productos.map((producto) => (
            <li key={producto.id} style={{ marginBottom: 12 }}>
              <div>nombre: {String(producto.nombre ?? '')}</div>
              <div>precio: {String(producto.precio ?? '')}</div>
              <div>id: {producto.id}</div>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
