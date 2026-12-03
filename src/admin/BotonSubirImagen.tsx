import { useRef, useState } from 'react'
import { procesarImagen } from './subirImagen'

interface BotonSubirImagenProps {
  onSubida: (dataUrl: string) => void
}

export function BotonSubirImagen({ onSubida }: BotonSubirImagenProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [procesando, setProcesando] = useState(false)
  const [error, setError] = useState('')

  async function handleArchivo(archivo: File | undefined) {
    if (!archivo) return
    setProcesando(true)
    setError('')
    try {
      onSubida(await procesarImagen(archivo))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo procesar la imagen.')
    } finally {
      setProcesando(false)
      // Permite volver a elegir el mismo archivo.
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleArchivo(e.target.files?.[0])}
      />
      <button
        type="button"
        disabled={procesando}
        onClick={() => inputRef.current?.click()}
        className="rounded-xl border border-blue-300 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-50 dark:border-blue-800 dark:text-blue-300 dark:hover:bg-blue-950"
      >
        {procesando ? 'Procesando...' : '📁 Subir imagen desde mi equipo'}
      </button>
      {error && <p className="mt-1 text-xs font-semibold text-rose-600">{error}</p>}
    </div>
  )
}
