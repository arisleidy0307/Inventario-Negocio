import type { EstadoSolicitud, ReporteSolicitudes } from '../../api/tipos'
import { EstadoVacio } from '../../componentes/EstadoVacio'
import { InsigniaEstado } from '../../componentes/Insignia'
import { Tabla } from '../../componentes/Tabla'
import { formatearMes, formatearNumero } from '../../utilidades/formato'
import estilos from './Reportes.module.css'

const ESTADOS: EstadoSolicitud[] = ['Pendiente', 'Aprobada', 'Aplicada', 'Rechazada']

/** Tabla mes × estado con los totales por estado. Los números vienen agrupados de la API (RF-REP-03). */
export function ReporteSolicitudesPorMes({ reporte }: { reporte: ReporteSolicitudes }) {
  if (reporte.total === 0) return <EstadoVacio texto="No hay solicitudes de permiso en ese rango." />

  const meses = [...new Set(reporte.filas.map((f) => f.mes))].sort()
  const cantidad = (mes: string, estado: EstadoSolicitud) =>
    reporte.filas.find((f) => f.mes === mes && f.estado === estado)?.cantidad ?? 0
  const totalDe = (estado: EstadoSolicitud) => reporte.porEstado.find((p) => p.estado === estado)?.cantidad ?? 0
  const mayor = Math.max(...ESTADOS.map(totalDe), 1)

  return (
    <>
      <ul className={estilos.barras} aria-label="Total por estado">
        {ESTADOS.map((estado) => (
          <li key={estado} className={estilos.barra}>
            <span className={estilos.etiquetaBarra}>
              <InsigniaEstado estado={estado} />
            </span>
            <span className={estilos.pista}>
              <span className={estilos.relleno} style={{ width: `${(totalDe(estado) / mayor) * 100}%` }} />
            </span>
            <span className="numero">{formatearNumero(totalDe(estado))}</span>
          </li>
        ))}
      </ul>
      <Tabla>
        <thead>
          <tr>
            <th>Mes</th>
            {ESTADOS.map((e) => (
              <th key={e} className="numero">
                {e}
              </th>
            ))}
            <th className="numero">Total</th>
          </tr>
        </thead>
        <tbody>
          {meses.map((mes) => (
            <tr key={mes}>
              <td>{formatearMes(mes)}</td>
              {ESTADOS.map((e) => (
                <td key={e} className="numero">
                  {formatearNumero(cantidad(mes, e))}
                </td>
              ))}
              <td className="numero">{formatearNumero(ESTADOS.reduce((suma, e) => suma + cantidad(mes, e), 0))}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Total</td>
            {ESTADOS.map((e) => (
              <td key={e} className="numero">
                {formatearNumero(totalDe(e))}
              </td>
            ))}
            <td className="numero">{formatearNumero(reporte.total)}</td>
          </tr>
        </tfoot>
      </Tabla>
    </>
  )
}
