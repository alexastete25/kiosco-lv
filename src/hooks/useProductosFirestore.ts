import { useEffect, useState } from 'react'
import { listarProductos } from '../admin/productosService'
import type { ProductoAdmin } from '../admin/productoModel'
import type { Product } from '../types'

const PLACEHOLDER = '/images/placeholder2.svg'

/** Convierte un producto de Firestore al formato que usan las tarjetas del catálogo. */
function aProductoCatalogo(producto: ProductoAdmin): Product {
  return {
    id: producto.id,
    name: producto.nombre,
    description: producto.descripcion,
    price: producto.precio,
    category: producto.categoria,
    image: producto.imagen || PLACEHOLDER,
    available: producto.activo,
    featured: producto.etiqueta === 'DESTACADO',
    bestSeller: producto.masVendido,
    badge: producto.etiqueta || undefined,
  }
}

/** Solo se muestran productos activos, con nombre y precio cargados. */
function esVisible(producto: ProductoAdmin): boolean {
  return (
    producto.activo &&
    !producto.faltantes.includes('activo') &&
    producto.nombre.trim() !== '' &&
    !producto.faltantes.includes('precio')
  )
}

export function useProductosFirestore() {
  const [productos, setProductos] = useState<Product[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelado = false
    listarProductos() // ya vienen ordenados por "orden"
      .then((lista) => {
        if (cancelado) return
        setProductos(lista.filter(esVisible).map(aProductoCatalogo))
        setCargando(false)
      })
      .catch((e) => {
        if (cancelado) return
        console.error('No se pudieron cargar los productos desde Firestore', e)
        setError(true)
        setCargando(false)
      })
    return () => {
      cancelado = true
    }
  }, [])

  return { productos, cargando, error }
}
