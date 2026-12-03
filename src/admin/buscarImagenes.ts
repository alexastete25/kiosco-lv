import { IMAGENES_LOCALES, normalizarTexto, palabrasClave } from './imagenesLocales'

export interface SugerenciaImagen {
  url: string
  miniatura: string
  titulo: string
  origen: 'foto' | 'local'
}

/** Coincidencia tolerante a plurales: "cervezas" ~ "cerveza", "galletitas" ~ "galletita". */
function coincide(a: string, b: string): boolean {
  if (a === b) return true
  const raiz = (p: string) => p.replace(/(es|s)$/, '')
  return raiz(a) === raiz(b) || (a.length >= 4 && b.startsWith(a)) || (b.length >= 4 && a.startsWith(b))
}

/** Busca entre las imágenes de public/images. Instantáneo, sin red. */
export function buscarImagenesLocales(nombre: string): SugerenciaImagen[] {
  const consulta = palabrasClave(nombre)
  if (consulta.length === 0) return []

  return IMAGENES_LOCALES.map((imagen) => {
    const nombreArchivo = normalizarTexto(imagen.ruta.split('/').pop()!.replace(/\.\w+$/, ''))
    let puntaje = 0
    for (const palabra of consulta) {
      // Marca en el nombre del archivo (quilmes.svg) pesa más que una categoría (cerveza).
      if (nombreArchivo.split(' ').some((p) => coincide(palabra, p.replace(/\d+/g, '')))) puntaje += 10
      else if (imagen.palabras.some((p) => coincide(palabra, p))) puntaje += 3
    }
    // Desempate por tamaño ("Coca Cola 500ml" → coca500.svg antes que coca15.svg),
    // solo si ya coincidió alguna palabra.
    const numeros = normalizarTexto(nombre).match(/\d+/g) ?? []
    if (puntaje > 0 && numeros.some((n) => nombreArchivo.includes(n))) puntaje += 2
    return { imagen, puntaje }
  })
    .filter((r) => r.puntaje > 0)
    .sort((a, b) => b.puntaje - a.puntaje)
    .map(({ imagen }) => ({ url: imagen.ruta, miniatura: imagen.ruta, titulo: imagen.etiqueta, origen: 'local' }))
}

interface HitOpenFoodFacts {
  code?: string
  product_name?: string
  brands?: string | string[]
  image_front_url?: string
  image_front_small_url?: string
}

/** Variantes que solo deberían ganar si el nombre las menciona. */
const MODIFICADORES = ['sin', 'zero', 'light', 'diet', 'cero']

/**
 * Busca fotos reales de productos en Open Food Facts (base abierta, licencia CC BY-SA).
 * Si el nombre completo no da resultados, reintenta sin la primera palabra, que suele ser
 * el tipo de producto ("Galletitas Oreo" → "Oreo").
 */
export async function buscarFotosOpenFoodFacts(nombre: string, signal?: AbortSignal): Promise<SugerenciaImagen[]> {
  const resultados = await buscarFotos(nombre, signal)
  const consulta = palabrasClave(nombre)
  if (resultados.length > 0 || consulta.length < 2) return resultados
  return buscarFotos(consulta.slice(1).join(' '), signal)
}

async function buscarFotos(nombre: string, signal?: AbortSignal): Promise<SugerenciaImagen[]> {
  const consulta = palabrasClave(nombre)
  if (consulta.length === 0) return []

  const params = new URLSearchParams({
    q: nombre,
    page_size: '24',
    fields: 'code,product_name,brands,image_front_url,image_front_small_url',
  })
  const respuesta = await fetch(`https://search.openfoodfacts.org/search?${params}`, { signal })
  if (!respuesta.ok) throw new Error(`Open Food Facts respondió ${respuesta.status}`)
  const json = (await respuesta.json()) as { hits?: HitOpenFoodFacts[] }

  const vistos = new Set<string>()
  return (json.hits ?? [])
    .filter((hit) => hit.image_front_url)
    .map((hit) => {
      const marcas = Array.isArray(hit.brands) ? hit.brands.join(' ') : (hit.brands ?? '')
      const texto = palabrasClave(`${hit.product_name ?? ''} ${marcas.replace(/\bxx:/g, '')}`)
      const coincidencias = consulta.filter((p) => texto.some((t) => coincide(p, t))).length
      const sobrantes = texto.filter((t) => !consulta.some((p) => coincide(p, t))).length
      const penalizacion = MODIFICADORES.filter((m) => texto.includes(m) && !consulta.includes(m)).length * 8
      // Los códigos de barra 779 son de productos argentinos.
      const argentino = hit.code?.startsWith('779') ? 4 : 0
      return { hit, puntaje: coincidencias * 10 - sobrantes - penalizacion + argentino, coincidencias }
    })
    .filter((r) => r.coincidencias > 0)
    .sort((a, b) => b.puntaje - a.puntaje)
    .filter(({ hit }) => (vistos.has(hit.image_front_url!) ? false : (vistos.add(hit.image_front_url!), true)))
    .slice(0, 8)
    .map(({ hit }) => ({
      url: hit.image_front_url!,
      miniatura: hit.image_front_small_url ?? hit.image_front_url!,
      titulo: hit.product_name || 'Foto de producto',
      origen: 'foto',
    }))
}
