// Firebase Authentication para el panel. Importa firebase.js para asegurar que la app
// ya esté inicializada; getAuth() usa esa app por defecto (no hace falta tocar firebase.js).
import '../firebase.js'
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import type { User } from 'firebase/auth'

export const auth = getAuth()

export function escucharSesion(callback: (usuario: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback)
}

export async function iniciarSesion(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(auth, email.trim(), password)
}

export async function cerrarSesion(): Promise<void> {
  await signOut(auth)
}

export function mensajeErrorAuth(error: unknown): string {
  const code = (error as { code?: string })?.code ?? ''
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'Correo o contraseña incorrectos.'
    case 'auth/too-many-requests':
      return 'Demasiados intentos. Esperá unos minutos y volvé a probar.'
    case 'auth/network-request-failed':
      return 'Sin conexión. Revisá internet y volvé a intentar.'
    case 'auth/operation-not-allowed':
      return 'El acceso con correo y contraseña no está habilitado en Firebase.'
    default:
      return 'No se pudo iniciar sesión. Intentá de nuevo.'
  }
}
