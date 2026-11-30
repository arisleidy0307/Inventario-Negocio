import { pedir } from './cliente'
import type { Mensaje, RespuestaLogin, UsuarioActual } from './tipos'

export const iniciarSesion = (correo: string, contrasena: string) =>
  pedir<RespuestaLogin>('/api/auth/login', { metodo: 'POST', cuerpo: { correo, contrasena } })

export const obtenerUsuarioActual = () => pedir<UsuarioActual>('/api/auth/yo')

export const cerrarSesion = () => pedir<Mensaje>('/api/auth/logout', { metodo: 'POST' })

export const registrar = (nombre: string, correo: string, contrasena: string) =>
  pedir<Mensaje>('/api/auth/registro', { metodo: 'POST', cuerpo: { nombre, correo, contrasena } })

export const reenviarActivacion = (correo: string) =>
  pedir<Mensaje>('/api/auth/reenviar-activacion', { metodo: 'POST', cuerpo: { correo } })

export const recuperarContrasena = (correo: string) =>
  pedir<Mensaje>('/api/auth/recuperar', { metodo: 'POST', cuerpo: { correo } })

export const restablecerContrasena = (codigo: string, nuevaContrasena: string) =>
  pedir<Mensaje>('/api/auth/restablecer', { metodo: 'POST', cuerpo: { codigo, nuevaContrasena } })

export const cambiarContrasena = (contrasenaActual: string, nuevaContrasena: string) =>
  pedir<Mensaje>('/api/auth/cambiar-password', { metodo: 'POST', cuerpo: { contrasenaActual, nuevaContrasena } })
