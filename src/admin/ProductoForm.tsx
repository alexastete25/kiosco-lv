import { useState } from 'react'
import type { FormEvent } from 'react'
import { COLORES, ETIQUETAS, validarProducto } from './productoModel'
import type { ColorProducto, ErroresForm, Etiqueta, ProductoData } from './productoModel'
import { ProductoPreview } from './ProductoPreview'
import { SelectorImagen } from './SelectorImagen'
import { BotonSubirImagen } from './BotonSubirImagen'
import { esImagenSubida, formatearTamano, tamanoDataUrl } from './subirImagen'
import categoriasCatalogo from '../data/categories.json'

const CATEGORIAS = categoriasCatalogo.map((categoria) => categoria.name)

interface ProductoFormProps {
  titulo: string
  inicial: ProductoData
  onGuardar: (producto: ProductoData) => Promise<void>
  onCancelar: () => void
}

/** Estado del formulario: precio y orden como texto para permitir edición libre. */
type FormState = Omit<ProductoData, 'precio' | 'orden'> & { precio: string; orden: string }

function aFormState(producto: ProductoData): FormState {
  return { ...producto, precio: String(producto.precio), orden: String(producto.orden) }
}

function aProducto(form: FormState): ProductoData {
  return {
    ...form,
    precio: form.precio.trim() === '' ? Number.NaN : Number(form.precio),
    orden: form.orden.trim() === '' ? Number.NaN : Number(form.orden),
  }
}

function CampoError({ mensaje }: { mensaje?: string }) {
  return mensaje ? <p className="mt-1 text-xs font-semibold text-rose-600">{mensaje}</p> : null
}

const inputClass =
  'mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white'

export function ProductoForm({ titulo, inicial, onGuardar, onCancelar }: ProductoFormProps) {
  const [form, setForm] = useState<FormState>(() => aFormState(inicial))
  const [errores, setErrores] = useState<ErroresForm>({})
  const [guardando, setGuardando] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState('')
  // Imagen automática solo al crear (formulario sin nombre ni imagen); al editar nunca se cambia sola.
  const [esNuevo] = useState(() => inicial.nombre === '' && inicial.imagen === '')
  const [imagenManual, setImagenManual] = useState(false)
  const imagenAutomatica = esNuevo && !imagenManual

  function set<K extends keyof FormState>(campo: K, valor: FormState[K]) {
    setForm((prev) => ({ ...prev, [campo]: valor }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const producto = aProducto(form)
    const nuevosErrores = validarProducto(producto)
    setErrores(nuevosErrores)
    if (Object.keys(nuevosErrores).length > 0) return

    setGuardando(true)
    setErrorGuardado('')
    try {
      await onGuardar(producto)
    } catch (error) {
      setErrorGuardado(error instanceof Error ? error.message : 'Error desconocido')
      setGuardando(false)
    }
  }

  const preview = aProducto(form)
  const previewSegura: ProductoData = {
    ...preview,
    precio: Number.isFinite(preview.precio) ? preview.precio : 0,
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <h2 className="text-lg font-black text-slate-900 dark:text-white">{titulo}</h2>

      <div className="mt-4 grid gap-6 md:grid-cols-[1fr_220px]">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 sm:col-span-2">
            Nombre *
            <input
              className={inputClass}
              value={form.nombre}
              onChange={(e) => set('nombre', e.target.value)}
              placeholder="Coca Cola 500ml"
            />
            <CampoError mensaje={errores.nombre} />
          </label>

          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Nombre corto
            <input
              className={inputClass}
              value={form.nombreCorto}
              onChange={(e) => set('nombreCorto', e.target.value)}
              placeholder="Coca 500"
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Precio *
            <input
              className={inputClass}
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={form.precio}
              onChange={(e) => set('precio', e.target.value)}
              placeholder="1800"
            />
            <CampoError mensaje={errores.precio} />
          </label>

          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 sm:col-span-2">
            Descripción
            <input
              className={inputClass}
              value={form.descripcion}
              onChange={(e) => set('descripcion', e.target.value)}
              placeholder="Botella descartable"
            />
          </label>

          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Imagen (URL o ruta)
              {imagenAutomatica && form.imagen && (
                <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                  AUTOMÁTICA
                </span>
              )}
              {esImagenSubida(form.imagen) ? (
                <div className={`${inputClass} flex items-center justify-between gap-2`}>
                  <span className="font-normal">
                    ✅ Imagen subida desde tu equipo ({formatearTamano(tamanoDataUrl(form.imagen))})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      set('imagen', '')
                      setImagenManual(false)
                    }}
                    className="text-xs font-bold text-rose-600 hover:underline"
                  >
                    Quitar
                  </button>
                </div>
              ) : (
                <input
                  className={inputClass}
                  value={form.imagen}
                  onChange={(e) => {
                    set('imagen', e.target.value)
                    setImagenManual(e.target.value.trim() !== '')
                  }}
                  placeholder="Se completa sola según el nombre, o pegá una URL / ruta"
                />
              )}
            </label>
            <div className="mt-2">
              <BotonSubirImagen
                onSubida={(dataUrl) => {
                  set('imagen', dataUrl)
                  setImagenManual(true)
                }}
              />
            </div>
            <SelectorImagen
              nombre={form.nombre}
              imagenActual={form.imagen}
              onMejorSugerencia={(url) => {
                if (imagenAutomatica) set('imagen', url)
              }}
              onElegir={(url) => {
                set('imagen', url)
                setImagenManual(true)
              }}
            />
          </div>

          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Etiqueta
            <select
              className={inputClass}
              value={form.etiqueta}
              onChange={(e) => set('etiqueta', e.target.value as Etiqueta)}
            >
              {ETIQUETAS.map((etiqueta) => (
                <option key={etiqueta} value={etiqueta}>
                  {etiqueta === '' ? '(vacío)' : etiqueta}
                </option>
              ))}
            </select>
            <CampoError mensaje={errores.etiqueta} />
          </label>

          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Color
            <select
              className={inputClass}
              value={form.color}
              onChange={(e) => set('color', e.target.value as ColorProducto)}
            >
              {COLORES.map((color) => (
                <option key={color} value={color}>
                  {color}
                </option>
              ))}
            </select>
            <CampoError mensaje={errores.color} />
          </label>

          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Orden
            <input
              className={inputClass}
              type="number"
              step="1"
              value={form.orden}
              onChange={(e) => set('orden', e.target.value)}
            />
            <CampoError mensaje={errores.orden} />
          </label>

          <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={form.activo}
              onChange={(e) => set('activo', e.target.checked)}
            />
            Activo (visible en el catálogo)
          </label>

          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Categoría *
            <select
              className={inputClass}
              value={form.categoria}
              onChange={(e) => set('categoria', e.target.value)}
            >
              <option value="">(elegí una)</option>
              {/* Si el producto tiene una categoría que ya no existe, se conserva como opción. */}
              {form.categoria && !CATEGORIAS.includes(form.categoria) && (
                <option value={form.categoria}>{form.categoria} (no está en la lista)</option>
              )}
              {CATEGORIAS.map((categoria) => (
                <option key={categoria} value={categoria}>
                  {categoria}
                </option>
              ))}
            </select>
            <CampoError mensaje={errores.categoria} />
          </label>

          <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={form.masVendido}
              onChange={(e) => set('masVendido', e.target.checked)}
            />
            Más vendido (sección “Más vendidos”)
          </label>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Vista previa</p>
          <ProductoPreview producto={previewSegura} />
        </div>
      </div>

      {errorGuardado && (
        <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
          No se pudo guardar. {errorGuardado}
        </p>
      )}

      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancelar}
          disabled={guardando}
          className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={guardando}
          className="rounded-2xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-bold text-white shadow-md hover:brightness-110 disabled:opacity-50"
        >
          {guardando ? 'Guardando...' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}
