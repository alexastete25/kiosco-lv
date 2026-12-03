import { useEffect, useRef, useState } from 'react'
import { buscarFotosOpenFoodFacts, buscarImagenesLocales } from './buscarImagenes'
import type { SugerenciaImagen } from './buscarImagenes'
import { IMAGENES_LOCALES } from './imagenesLocales'

interface SelectorImagenProps {
  nombre: string
  imagenActual: string
  /** Se llama con la mejor sugerencia cada vez que termina una búsqueda ('' si no hay). */
  onMejorSugerencia: (url: string) => void
  /** El usuario eligió una imagen haciendo clic. */
  onElegir: (url: string) => void
}

const ESPERA_MS = 600

export function SelectorImagen({ nombre, imagenActual, onMejorSugerencia, onElegir }: SelectorImagenProps) {
  const [fotos, setFotos] = useState<SugerenciaImagen[]>([])
  const [locales, setLocales] = useState<SugerenciaImagen[]>([])
  const [buscando, setBuscando] = useState(false)
  const [errorFotos, setErrorFotos] = useState(false)
  const [verTodas, setVerTodas] = useState(false)

  // Ref para no relanzar la búsqueda si el padre recrea la función en cada render.
  const mejorRef = useRef(onMejorSugerencia)
  mejorRef.current = onMejorSugerencia

  useEffect(() => {
    const encontradasLocales = buscarImagenesLocales(nombre)
    setLocales(encontradasLocales)
    setErrorFotos(false)

    if (nombre.trim().length < 3) {
      setFotos([])
      setBuscando(false)
      mejorRef.current(encontradasLocales[0]?.url ?? '')
      return
    }

    const controlador = new AbortController()
    setBuscando(true)
    const timer = window.setTimeout(async () => {
      let encontradasFotos: SugerenciaImagen[] = []
      try {
        encontradasFotos = await buscarFotosOpenFoodFacts(nombre, controlador.signal)
      } catch {
        if (controlador.signal.aborted) return
        setErrorFotos(true)
      }
      if (controlador.signal.aborted) return
      setFotos(encontradasFotos)
      setBuscando(false)
      // Prioridad: foto real > imagen propia > nada.
      mejorRef.current(encontradasFotos[0]?.url ?? encontradasLocales[0]?.url ?? '')
    }, ESPERA_MS)

    return () => {
      window.clearTimeout(timer)
      controlador.abort()
    }
  }, [nombre])

  const sugerencias = [...fotos, ...locales]
  const todas: SugerenciaImagen[] = IMAGENES_LOCALES.map((imagen) => ({
    url: imagen.ruta,
    miniatura: imagen.ruta,
    titulo: imagen.etiqueta,
    origen: 'local',
  }))

  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>
          {buscando
            ? 'Buscando imágenes...'
            : nombre.trim() === ''
              ? 'Escribí el nombre para ver sugerencias.'
              : sugerencias.length === 0
                ? 'Sin sugerencias para este nombre.'
                : 'Sugerencias (clic para elegir):'}
          {errorFotos && ' No se pudo consultar Open Food Facts; se muestran solo tus imágenes.'}
        </span>
        <button
          type="button"
          onClick={() => setVerTodas((v) => !v)}
          className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
        >
          {verTodas ? 'Ocultar mis imágenes' : 'Ver todas mis imágenes'}
        </button>
      </div>

      {sugerencias.length > 0 && <Tira items={sugerencias} actual={imagenActual} onElegir={onElegir} />}

      {verTodas && (
        <div className="mt-2 rounded-xl border border-slate-200 p-2 dark:border-slate-700">
          <Tira items={todas} actual={imagenActual} onElegir={onElegir} envolver />
        </div>
      )}

      {fotos.length > 0 && (
        <p className="mt-1 text-[10px] text-slate-400">
          Fotos: Open Food Facts (CC BY-SA). Se enlazan desde sus servidores.
        </p>
      )}
    </div>
  )
}

function Tira({
  items,
  actual,
  onElegir,
  envolver = false,
}: {
  items: SugerenciaImagen[]
  actual: string
  onElegir: (url: string) => void
  envolver?: boolean
}) {
  const [rotas, setRotas] = useState<Set<string>>(() => new Set())

  return (
    <ul className={`mt-2 flex gap-2 ${envolver ? 'flex-wrap' : 'overflow-x-auto pb-1'}`}>
      {items.filter((item) => !rotas.has(item.url)).map((item) => {
        const elegida = item.url === actual
        return (
          <li key={item.url} className="shrink-0">
            <button
              type="button"
              title={item.titulo}
              onClick={() => onElegir(item.url)}
              className={`relative block h-16 w-16 overflow-hidden rounded-xl border-2 bg-white transition hover:scale-105 ${
                elegida ? 'border-blue-600 ring-2 ring-blue-500/30' : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <img
                src={item.miniatura}
                alt={item.titulo}
                loading="lazy"
                className="h-full w-full object-contain"
                onError={() => setRotas((prev) => new Set(prev).add(item.url))}
              />
              {item.origen === 'foto' && (
                <span className="absolute bottom-0 right-0 rounded-tl-md bg-slate-900/70 px-1 text-[8px] font-bold text-white">
                  FOTO
                </span>
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
