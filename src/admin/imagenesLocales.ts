// Imágenes de public/images, detectadas automáticamente (las nuevas aparecen solas).
// Se usa products.json SOLO como lectura para saber qué producto/categoría representa cada imagen.
import productosCatalogo from '../data/products.json'

export interface ImagenLocal {
  ruta: string
  /** Texto normalizado con el que se compara: archivo + nombre + categoría + sinónimos. */
  palabras: string[]
  etiqueta: string
}

const archivos = Object.keys(import.meta.glob('/public/images/*.{svg,png,jpg,jpeg,webp}'))

/** Sinónimos por categoría del catálogo (normalizados, sin tildes). */
const SINONIMOS_CATEGORIA: Record<string, string[]> = {
  bebidas: ['bebida', 'gaseosa', 'refresco'],
  energizantes: ['energizante', 'energetica', 'energy'],
  cervezas: ['cerveza', 'birra', 'lata', 'porron'],
  vinos: ['vino'],
  snacks: ['snack', 'papas', 'fritas'],
  golosinas: ['golosina', 'caramelo', 'gomita'],
  chocolates: ['chocolate', 'chocolatin'],
  galletitas: ['galletita', 'galleta', 'galletas'],
  helados: ['helado'],
  cigarrillos: ['cigarrillo', 'cigarro', 'puchos', 'atado'],
}

export function normalizarTexto(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

const UNIDADES = new Set(['ml', 'cc', 'lt', 'gr', 'kg', 'con', 'los', 'las', 'del', 'por'])

/** Palabras significativas: sin números, unidades ni palabras de menos de 3 letras. */
export function palabrasClave(texto: string): string[] {
  return normalizarTexto(texto)
    .split(' ')
    .filter((p) => p.length >= 3 && !/^\d/.test(p) && !UNIDADES.has(p))
}

function construir(): ImagenLocal[] {
  return archivos
    .map((archivo) => {
      const ruta = archivo.replace(/^\/public/, '')
      const nombreArchivo = ruta.split('/').pop()!.replace(/\.\w+$/, '')
      const producto = productosCatalogo.find((p) => p.image === ruta)
      const categoria = producto ? normalizarTexto(producto.category) : ''
      const palabras = new Set<string>([
        ...palabrasClave(nombreArchivo.replace(/[-_]/g, ' ').replace(/\d+/g, ' ')),
        ...(producto ? palabrasClave(producto.name) : []),
        ...palabrasClave(categoria),
        ...(SINONIMOS_CATEGORIA[categoria] ?? []),
      ])
      return { ruta, palabras: [...palabras], etiqueta: producto?.name ?? nombreArchivo }
    })
    .filter((imagen) => !/placeholder/i.test(imagen.ruta))
}

export const IMAGENES_LOCALES: ImagenLocal[] = construir()
