import { pedir } from './cliente'
import type { Mensaje, Rol, UsuarioResumen } from './tipos'

export const listarUsuarios = () => pedir<UsuarioResumen[]>('/api/usuarios')

export const cambiarRol = (id: number, rol: Rol) =>
  pedir<Mensaje>(`/api/usuarios/${id}/rol`, { metodo: 'PUT', cuerpo: { rol } })

export const desactivarUsuario = (id: number) => pedir<Mensaje>(`/api/usuarios/${id}/desactivar`, { metodo: 'POST' })

export const reactivarUsuario = (id: number) => pedir<Mensaje>(`/api/usuarios/${id}/reactivar`, { metodo: 'POST' })

export const forzarRestablecimiento = (id: number) =>
  pedir<Mensaje>(`/api/usuarios/${id}/forzar-restablecimiento`, { metodo: 'POST' })
