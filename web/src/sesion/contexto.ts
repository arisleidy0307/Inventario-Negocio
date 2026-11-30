import { createContext, useContext } from 'react'
import type { UsuarioActual } from '../api/tipos'

export interface ValorSesion {
  /** El usuario según `GET /api/auth/yo`: la fuente de verdad del rol y los permisos. */
  usuario: UsuarioActual | null
  /** Mientras se comprueba la sesión guardada al abrir la aplicación. */
  comprobando: boolean
  /** Mensaje para la pantalla de inicio de sesión (sesión vencida, contraseña cambiada...). */
  aviso: string | null
  iniciarSesion: (correo: string, contrasena: string) => Promise<void>
  cerrarSesion: () => Promise<void>
  /** Olvida la sesión sin llamar a la API, cuando el servidor ya la invalidó. */
  terminarSesion: (aviso: string) => void
  recargarUsuario: () => Promise<void>
  limpiarAviso: () => void
}

export const ContextoSesion = createContext<ValorSesion | null>(null)

export function useSesion(): ValorSesion {
  const valor = useContext(ContextoSesion)
  if (!valor) throw new Error('useSesion debe usarse dentro de ProveedorSesion')
  return valor
}

/** Para las páginas que solo se muestran con sesión iniciada. */
export function useUsuario(): UsuarioActual {
  const { usuario } = useSesion()
  if (!usuario) throw new Error('useUsuario debe usarse dentro de una ruta protegida')
  return usuario
}
