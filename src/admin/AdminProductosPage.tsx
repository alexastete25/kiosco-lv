import { useCallback, useEffect, useState } from 'react'
import { formatPrice } from '../lib/format'
import { CAMPOS, COLOR_CLASES, PRODUCTO_VACIO } from './productoModel'
import type { ProductoAdmin, ProductoData } from './productoModel'
import { actualizarProducto, crearProducto, eliminarProducto, listarProductos } from './productosService'
import { ProductoForm } from './ProductoForm'
import { ProductoPreview } from './ProductoPreview'
import { esImagenSubida, formatearTamano, tamanoDataUrl } from './subirImagen'
import type { User } from 'firebase/auth'
import { cerrarSesion, escucharSesion } from './auth'
import { LoginAdmin } from './LoginAdmin'

type Modo = { tipo: 'lista' } | { tipo: 'nuevo' } | { tipo: 'editar'; producto: ProductoAdmin }

function aData(producto: ProductoAdmin): ProductoData {
  const { nombre, nombreCorto, descripcion, precio, imagen, etiqueta, color, activo, orden, categoria, masVendido } =
    producto
  return { nombre, nombreCorto, descripcion, precio, imagen, etiqueta, color, activo, orden, categoria, masVendido }
}

function valorVisible(producto: ProductoAdmin, campo: keyof ProductoData): string {
  if (campo in producto.valoresInvalidos) {
    return `${JSON.stringify(producto.valoresInvalidos[campo])} (inválido)`
  }
  if (producto.faltantes.includes(campo)) return '—'
  const valor = producto[campo]
  if (campo === 'precio') return formatPrice(valor as number)
  if (campo === 'imagen' && esImagenSubida(producto.imagen)) {
    return `imagen subida (${formatearTamano(tamanoDataUrl(producto.imagen))})`
  }
  if (typeof valor === 'boolean') return valor ? 'sí' : 'no'
  if (valor === '') return '(vacío)'
  return String(valor)
}

/** Punto de entrada de /admin-productos: pide iniciar sesión antes de mostrar el panel. */
export function AdminProductosPage() {
  const [usuario, setUsuario] = useState<User | null | undefined>(undefined)

  useEffect(() => escucharSesion(setUsuario), [])

  if (usuario === undefined) {
    return <p className="mx-auto max-w-6xl px-4 py-10 text-slate-500">Verificando sesión...</p>
  }
  if (usuario === null) return <LoginAdmin />
  return <PanelProductos email={usuario.email ?? ''} />
}

function PanelProductos({ email }: { email: string }) {
  const [productos, setProductos] = useState<ProductoAdmin[]>([])
  const [estado, setEstado] = useState<'cargando' | 'ok' | 'error'>('cargando')
  const [errorCarga, setErrorCarga] = useState('')
  const [modo, setModo] = useState<Modo>({ tipo: 'lista' })
  const [aEliminar, setAEliminar] = useState<ProductoAdmin | null>(null)
  const [eliminando, setEliminando] = useState(false)
  const [errorEliminar, setErrorEliminar] = useState('')
  const [aviso, setAviso] = useState('')

  const cargar = useCallback(async () => {
    setEstado('cargando')
    try {
      setProductos(await listarProductos())
      setEstado('ok')
    } catch (error) {
      setErrorCarga(error instanceof Error ? error.message : 'Error desconocido')
      setEstado('error')
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  useEffect(() => {
    if (!aviso) return
    const timer = window.setTimeout(() => setAviso(''), 3000)
    return () => window.clearTimeout(timer)
  }, [aviso])

  async function guardarNuevo(producto: ProductoData) {
    await crearProducto(producto)
    setModo({ tipo: 'lista' })
    setAviso(`Producto "${producto.nombre}" creado.`)
    await cargar()
  }

  async function guardarEdicion(id: string, producto: ProductoData) {
    await actualizarProducto(id, producto)
    setModo({ tipo: 'lista' })
    setAviso(`Producto "${producto.nombre}" actualizado.`)
    await cargar()
  }

  async function confirmarEliminar() {
    if (!aEliminar) return
    setEliminando(true)
    setErrorEliminar('')
    try {
      await eliminarProducto(aEliminar.id)
      setAviso(`Producto "${aEliminar.nombre || aEliminar.id}" eliminado.`)
      setAEliminar(null)
      await cargar()
    } catch (error) {
      setErrorEliminar(error instanceof Error ? error.message : 'Error desconocido')
    } finally {
      setEliminando(false)
    }
  }

  function abrir(nuevoModo: Modo) {
    setModo(nuevoModo)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const siguienteOrden = productos.reduce((max, p) => (p.faltantes.includes('orden') ? max : Math.max(max, p.orden)), 0) + 1
  const incompletos = productos.filter((p) => p.faltantes.length > 0).length

  return (
    <main className="mx-auto min-h-dvh max-w-6xl px-4 py-8">
      <div className="mb-4 flex flex-wrap items-center justify-end gap-3 text-xs text-slate-500 dark:text-slate-400">
        <span>Sesión: {email}</span>
        <button
          type="button"
          onClick={() => void cerrarSesion()}
          className="rounded-xl border border-slate-300 px-3 py-1 font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Cerrar sesión
        </button>
      </div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">Panel administrativo</p>
          <h1 className="mt-1 text-2xl font-black text-slate-900 dark:text-white">Productos (Firestore)</h1>
          {estado === 'ok' && (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {productos.length} producto(s){incompletos > 0 && ` · ${incompletos} incompleto(s)`}
            </p>
          )}
        </div>
        {modo.tipo === 'lista' && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void cargar()}
              className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Recargar
            </button>
            <button
              type="button"
              onClick={() => abrir({ tipo: 'nuevo' })}
              className="rounded-2xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-bold text-white shadow-md hover:brightness-110"
            >
              + Nuevo producto
            </button>
          </div>
        )}
      </header>

      {aviso && (
        <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          {aviso}
        </p>
      )}

      {modo.tipo === 'nuevo' && (
        <div className="mt-6">
          <ProductoForm
            titulo="Nuevo producto"
            inicial={{ ...PRODUCTO_VACIO, orden: siguienteOrden }}
            onGuardar={guardarNuevo}
            onCancelar={() => setModo({ tipo: 'lista' })}
          />
        </div>
      )}

      {modo.tipo === 'editar' && (
        <div className="mt-6">
          <ProductoForm
            key={modo.producto.id}
            titulo={`Editar: ${modo.producto.nombre || modo.producto.id}`}
            inicial={aData(modo.producto)}
            onGuardar={(producto) => guardarEdicion(modo.producto.id, producto)}
            onCancelar={() => setModo({ tipo: 'lista' })}
          />
        </div>
      )}

      {estado === 'cargando' && <p className="mt-8 text-slate-500">Cargando productos...</p>}

      {estado === 'error' && (
        <p className="mt-8 rounded-xl bg-rose-50 p-4 text-sm font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
          No se pudieron leer los productos. {errorCarga}
        </p>
      )}

      {estado === 'ok' && productos.length === 0 && (
        <p className="mt-8 text-slate-500">La colección "productos" está vacía.</p>
      )}

      {estado === 'ok' && productos.length > 0 && (
        <ul className="mt-8 grid gap-4 lg:grid-cols-2">
          {productos.map((producto) => (
            <li
              key={producto.id}
              className={`flex gap-4 rounded-3xl border bg-white p-4 shadow-sm dark:bg-slate-900 ${
                producto.faltantes.length > 0
                  ? 'border-amber-300 dark:border-amber-700'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="w-36 shrink-0">
                <ProductoPreview producto={producto} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      producto.activo
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {producto.activo ? 'ACTIVO' : 'INACTIVO'}
                  </span>
                  <span className="truncate text-xs text-slate-400">id: {producto.id}</span>
                </div>

                {producto.faltantes.length > 0 && (
                  <p className="mt-2 rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    Incompleto: {producto.faltantes.join(', ')}
                  </p>
                )}

                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
                  {CAMPOS.map((campo) => (
                    <div key={campo} className="contents">
                      <dt className="font-semibold text-slate-500 dark:text-slate-400">{campo}</dt>
                      <dd
                        className={`truncate ${
                          producto.faltantes.includes(campo) ? 'text-amber-600' : 'text-slate-800 dark:text-slate-200'
                        }`}
                        title={valorVisible(producto, campo)}
                      >
                        {campo === 'color' && !producto.faltantes.includes('color') && (
                          <span
                            className={`mr-1 inline-block h-2.5 w-2.5 rounded-full align-middle ${COLOR_CLASES[producto.color].punto}`}
                          />
                        )}
                        {valorVisible(producto, campo)}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => abrir({ tipo: 'editar', producto })}
                    className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorEliminar('')
                      setAEliminar(producto)
                    }}
                    className="rounded-xl border border-rose-300 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:hover:bg-rose-950"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {aEliminar && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          onClick={() => !eliminando && setAEliminar(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-900"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="text-lg font-black text-slate-900 dark:text-white">¿Eliminar producto?</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Se eliminará <strong>{aEliminar.nombre || aEliminar.id}</strong> de Firestore. Esta acción no se puede
              deshacer.
            </p>
            {errorEliminar && (
              <p className="mt-3 text-sm font-semibold text-rose-600">No se pudo eliminar. {errorEliminar}</p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={eliminando}
                onClick={() => setAEliminar(null)}
                className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={eliminando}
                onClick={() => void confirmarEliminar()}
                className="rounded-2xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {eliminando ? 'Eliminando...' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
