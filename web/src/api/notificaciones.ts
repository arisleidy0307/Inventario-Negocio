import { pedir } from './cliente'
import type { Preferencias } from './tipos'

export const obtenerPreferencias = () => pedir<Preferencias>('/api/notificaciones/preferencias')

export const guardarPreferencias = (correo: boolean) =>
  pedir<Preferencias>('/api/notificaciones/preferencias', { metodo: 'PUT', cuerpo: { correo } })
