import { pedir } from './cliente'
import { conFiltros, type RangoFechas } from './consultas'
import type { ConsultaAuditoria } from './tipos'

export interface FiltrosAuditoria extends RangoFechas {
  /** Quién actuó. */
  usuarioId: string
  entidad: string
}

export const consultarAuditoria = (filtros: FiltrosAuditoria) =>
  pedir<ConsultaAuditoria>(conFiltros('/api/auditoria', { ...filtros }))
