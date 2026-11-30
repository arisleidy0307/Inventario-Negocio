import { pedir } from './cliente'
import type { SolicitudPermiso } from './tipos'

const BASE = '/api/solicitudes-permiso'

export const listarOperacionesOtorgables = () => pedir<string[]>(`${BASE}/operaciones`)

export const crearSolicitud = (operacion: string, justificacion: string | null) =>
  pedir<SolicitudPermiso>(BASE, { metodo: 'POST', cuerpo: { operacion, justificacion } })

export const listarMisSolicitudes = () => pedir<SolicitudPermiso[]>(`${BASE}/mias`)

export const listarPendientes = () => pedir<SolicitudPermiso[]>(`${BASE}/pendientes`)

export const aprobarSolicitud = (id: number) => pedir<SolicitudPermiso>(`${BASE}/${id}/aprobar`, { metodo: 'POST' })

export const rechazarSolicitud = (id: number, motivo: string) =>
  pedir<SolicitudPermiso>(`${BASE}/${id}/rechazar`, { metodo: 'POST', cuerpo: { motivo } })
