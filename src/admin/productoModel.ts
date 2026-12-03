export const ETIQUETAS = ['', 'OFERTA', 'DESTACADO'] as const
export type Etiqueta = (typeof ETIQUETAS)[number]

export const COLORES = ['rojo', 'azul', 'naranja', 'verde', 'violeta', 'otro'] as const
export type ColorProducto = (typeof COLORES)[number]

/** Datos que se guardan en Firestore (colección "productos"). */
export interface ProductoData {
  nombre: string
  nombreCorto: string
  descripcion: string
  precio: number
  imagen: string
  etiqueta: Etiqueta
  color: ColorProducto
  activo: boolean
  orden: number
  /** Nombre de una categoría de src/data/categories.json (para filtrar en el catálogo). */
  categoria: string
  /** Aparece en la sección "Más vendidos" del catálogo. */
  masVendido: boolean
}

/** Producto leído desde Firestore, ya normalizado para mostrarlo sin errores. */
export interface ProductoAdmin extends ProductoData {
  id: string
  /** Campos ausentes o con un tipo/valor inválido en el documento original. */
  faltantes: (keyof ProductoData)[]
  /** Valores originales que no coinciden con las opciones permitidas (para mostrarlos). */
  valoresInvalidos: Partial<Record<keyof ProductoData, unknown>>
}

export const PRODUCTO_VACIO: ProductoData = {
  nombre: '',
  nombreCorto: '',
  descripcion: '',
  precio: 0,
  imagen: '',
  etiqueta: '',
  color: 'otro',
  activo: true,
  orden: 0,
  categoria: '',
  masVendido: false,
}

export const CAMPOS: (keyof ProductoData)[] = [
  'nombre',
  'nombreCorto',
  'descripcion',
  'precio',
  'imagen',
  'etiqueta',
  'color',
  'activo',
  'orden',
  'categoria',
  'masVendido',
]

function esNumero(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/** Convierte un documento cualquiera en un ProductoAdmin seguro, registrando lo que falta. */
export function normalizarProducto(id: string, data: Record<string, unknown>): ProductoAdmin {
  const faltantes: (keyof ProductoData)[] = []
  const valoresInvalidos: ProductoAdmin['valoresInvalidos'] = {}

  function texto(campo: 'nombre' | 'nombreCorto' | 'descripcion' | 'imagen' | 'categoria'): string {
    const value = data[campo]
    if (typeof value === 'string' && value.trim() !== '') return value
    faltantes.push(campo)
    if (value !== undefined && typeof value !== 'string') valoresInvalidos[campo] = value
    return ''
  }

  function numero(campo: 'precio' | 'orden'): number {
    const value = data[campo]
    if (esNumero(value)) return value
    if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) {
      valoresInvalidos[campo] = value
      return Number(value)
    }
    faltantes.push(campo)
    if (value !== undefined) valoresInvalidos[campo] = value
    return 0
  }

  const etiquetaRaw = data.etiqueta
  let etiqueta: Etiqueta = ''
  if (etiquetaRaw === undefined || etiquetaRaw === null) {
    faltantes.push('etiqueta')
  } else if ((ETIQUETAS as readonly unknown[]).includes(etiquetaRaw)) {
    etiqueta = etiquetaRaw as Etiqueta
  } else {
    faltantes.push('etiqueta')
    valoresInvalidos.etiqueta = etiquetaRaw
  }

  const colorRaw = data.color
  let color: ColorProducto = 'otro'
  if ((COLORES as readonly unknown[]).includes(colorRaw)) {
    color = colorRaw as ColorProducto
  } else {
    faltantes.push('color')
    if (colorRaw !== undefined) valoresInvalidos.color = colorRaw
  }

  const activoRaw = data.activo
  let activo = false
  if (typeof activoRaw === 'boolean') {
    activo = activoRaw
  } else {
    faltantes.push('activo')
    if (activoRaw !== undefined) valoresInvalidos.activo = activoRaw
  }

  return {
    id,
    nombre: texto('nombre'),
    nombreCorto: texto('nombreCorto'),
    descripcion: texto('descripcion'),
    precio: numero('precio'),
    imagen: texto('imagen'),
    etiqueta,
    color,
    activo,
    orden: numero('orden'),
    categoria: texto('categoria'),
    // Opcional: si no existe se toma como "no" sin marcar el producto como incompleto.
    masVendido: data.masVendido === true,
    faltantes: CAMPOS.filter((campo) => faltantes.includes(campo)),
    valoresInvalidos,
  }
}

/** Ordena por "orden" ascendente; los productos sin orden van al final, luego por nombre. */
export function ordenarProductos(productos: ProductoAdmin[]): ProductoAdmin[] {
  return [...productos].sort((a, b) => {
    const aSin = a.faltantes.includes('orden')
    const bSin = b.faltantes.includes('orden')
    if (aSin !== bSin) return aSin ? 1 : -1
    if (a.orden !== b.orden) return a.orden - b.orden
    return a.nombre.localeCompare(b.nombre, 'es')
  })
}

export type ErroresForm = Partial<Record<keyof ProductoData, string>>

export function validarProducto(producto: ProductoData): ErroresForm {
  const errores: ErroresForm = {}
  if (producto.nombre.trim() === '') errores.nombre = 'El nombre es obligatorio.'
  if (producto.categoria.trim() === '') errores.categoria = 'Elegí una categoría para que aparezca en el filtro del catálogo.'
  if (!esNumero(producto.precio) || producto.precio < 0) {
    errores.precio = 'El precio debe ser un número mayor o igual a 0.'
  }
  if (!Number.isInteger(producto.orden)) errores.orden = 'El orden debe ser un número entero.'
  if (!(ETIQUETAS as readonly string[]).includes(producto.etiqueta)) errores.etiqueta = 'Etiqueta inválida.'
  if (!(COLORES as readonly string[]).includes(producto.color)) errores.color = 'Color inválido.'
  return errores
}

/** Limpia espacios sobrantes antes de guardar. */
export function limpiarProducto(producto: ProductoData): ProductoData {
  return {
    ...producto,
    nombre: producto.nombre.trim(),
    nombreCorto: producto.nombreCorto.trim(),
    categoria: producto.categoria.trim(),
    descripcion: producto.descripcion.trim(),
    imagen: producto.imagen.trim(),
  }
}

/** Clases de Tailwind para representar cada color en el panel. */
export const COLOR_CLASES: Record<ColorProducto, { punto: string; fondo: string }> = {
  rojo: { punto: 'bg-rose-500', fondo: 'bg-rose-100 dark:bg-rose-950' },
  azul: { punto: 'bg-blue-500', fondo: 'bg-blue-100 dark:bg-blue-950' },
  naranja: { punto: 'bg-orange-500', fondo: 'bg-orange-100 dark:bg-orange-950' },
  verde: { punto: 'bg-emerald-500', fondo: 'bg-emerald-100 dark:bg-emerald-950' },
  violeta: { punto: 'bg-violet-500', fondo: 'bg-violet-100 dark:bg-violet-950' },
  otro: { punto: 'bg-slate-400', fondo: 'bg-slate-100 dark:bg-slate-800' },
}
