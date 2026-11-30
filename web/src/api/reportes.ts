import { pedir } from './cliente'
import { conFiltros, type RangoFechas } from './consultas'
import type { ReporteCompras, ReporteSolicitudes } from './tipos'

export const reporteSolicitudes = (rango: RangoFechas) =>
  pedir<ReporteSolicitudes>(conFiltros('/api/reportes/solicitudes-permiso', { ...rango }))

export const reporteCompras = (rango: RangoFechas) =>
  pedir<ReporteCompras>(conFiltros('/api/reportes/compras-por-proveedor', { ...rango }))
