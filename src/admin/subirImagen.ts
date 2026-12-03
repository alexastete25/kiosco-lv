// Convierte una imagen elegida desde el equipo en un "data URL" liviano para guardarlo
// directamente en el campo "imagen" del producto en Firestore (sin servicios extra).
// Límite de Firestore: 1 MiB por documento; apuntamos a ~150 KB como máximo.

const LADO_MAXIMO = 480
const TAMANO_OBJETIVO = 150 * 1024
const TAMANO_LIMITE = 400 * 1024

export function esImagenSubida(imagen: string): boolean {
  return imagen.startsWith('data:image/')
}

/** Tamaño aproximado en bytes de un data URL base64. */
export function tamanoDataUrl(dataUrl: string): number {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
  return Math.round((base64.length * 3) / 4)
}

export function formatearTamano(bytes: number): string {
  return bytes < 1024 ? `${bytes} B` : `${Math.round(bytes / 1024)} KB`
}

function cargarImagen(archivo: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(archivo)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('El archivo no es una imagen que el navegador pueda leer.'))
    }
    img.src = url
  })
}

export async function procesarImagen(archivo: File): Promise<string> {
  if (!archivo.type.startsWith('image/')) throw new Error('Elegí un archivo de imagen (JPG, PNG, WEBP...).')

  const img = await cargarImagen(archivo)
  const escala = Math.min(1, LADO_MAXIMO / Math.max(img.naturalWidth, img.naturalHeight))
  const ancho = Math.max(1, Math.round(img.naturalWidth * escala))
  const alto = Math.max(1, Math.round(img.naturalHeight * escala))

  const canvas = document.createElement('canvas')
  canvas.width = ancho
  canvas.height = alto
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('El navegador no permite procesar imágenes.')
  // Fondo blanco: evita fondos negros si se termina usando JPEG con una imagen transparente.
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, ancho, alto)
  ctx.drawImage(img, 0, 0, ancho, alto)

  // WEBP si el navegador lo soporta; si no, JPEG. Baja la calidad hasta entrar en el objetivo.
  const soportaWebp = canvas.toDataURL('image/webp').startsWith('data:image/webp')
  const formato = soportaWebp ? 'image/webp' : 'image/jpeg'
  let resultado = ''
  for (const calidad of [0.85, 0.75, 0.65, 0.5, 0.4]) {
    resultado = canvas.toDataURL(formato, calidad)
    if (tamanoDataUrl(resultado) <= TAMANO_OBJETIVO) break
  }

  if (tamanoDataUrl(resultado) > TAMANO_LIMITE) {
    throw new Error('La imagen sigue siendo demasiado pesada después de achicarla. Probá con otra.')
  }
  return resultado
}
