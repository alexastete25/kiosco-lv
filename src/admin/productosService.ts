import { addDoc, collection, deleteDoc, doc, getDocs, updateDoc } from 'firebase/firestore'
import { db } from '../firebase.js'
import { limpiarProducto, normalizarProducto, ordenarProductos } from './productoModel'
import type { ProductoAdmin, ProductoData } from './productoModel'

const COLECCION = 'productos'

export async function listarProductos(): Promise<ProductoAdmin[]> {
  // Sin orderBy de Firestore: excluiría documentos que no tienen el campo "orden".
  const snapshot = await getDocs(collection(db, COLECCION))
  const productos = snapshot.docs.map((item) => normalizarProducto(item.id, item.data()))
  return ordenarProductos(productos)
}

export async function crearProducto(producto: ProductoData): Promise<string> {
  const ref = await addDoc(collection(db, COLECCION), limpiarProducto(producto))
  return ref.id
}

/** Actualiza solo los campos del panel; cualquier otro campo del documento se conserva. */
export async function actualizarProducto(id: string, producto: ProductoData): Promise<void> {
  await updateDoc(doc(db, COLECCION, id), { ...limpiarProducto(producto) })
}

export async function eliminarProducto(id: string): Promise<void> {
  await deleteDoc(doc(db, COLECCION, id))
}
