import { pedir } from './cliente'
import { conFiltros } from './consultas'
import type { CorreoEnCola, EstadoCorreo } from './tipos'

export const listarCorreos = (estado?: EstadoCorreo | '') => pedir<CorreoEnCola[]>(conFiltros('/api/correos', { estado }))
