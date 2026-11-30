import { pedir } from './cliente'
import type { Bandeja, Notificacion, Preferencias } from './tipos'

export const obtenerBandeja = (soloNoLeidas = false) =>
  pedir<Bandeja>(`/api/notificaciones${soloNoLeidas ? '?soloNoLeidas=true' : ''}`)

export const marcarLeida = (id: number) => pedir<Notificacion>(`/api/notificaciones/${id}/leer`, { metodo: 'POST' })

export const obtenerPreferencias = () => pedir<Preferencias>('/api/notificaciones/preferencias')

export const guardarPreferencias = (correo: boolean) =>
  pedir<Preferencias>('/api/notificaciones/preferencias', { metodo: 'PUT', cuerpo: { correo } })

/** Aviso dentro de la página para que la campana vuelva a contar las no leídas. */
export const EVENTO_BANDEJA = 'stockcore:bandeja-cambiada'
export const avisarCambioBandeja = () => window.dispatchEvent(new Event(EVENTO_BANDEJA))
