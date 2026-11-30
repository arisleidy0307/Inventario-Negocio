import type { ReporteCompras } from '../../api/tipos'
import { EstadoVacio } from '../../componentes/EstadoVacio'
import { Tabla } from '../../componentes/Tabla'
import { formatearDinero, formatearNumero } from '../../utilidades/formato'

/** Una fila por proveedor, del mayor monto al menor, como la ordena la API. */
export function ReporteComprasPorProveedor({ reporte }: { reporte: ReporteCompras }) {
  if (reporte.filas.length === 0) return <EstadoVacio texto="No se recibieron órdenes de compra en ese rango." />

  return (
    <Tabla>
      <thead>
        <tr>
          <th>Proveedor</th>
          <th className="numero">Órdenes recibidas</th>
          <th className="numero">Unidades</th>
          <th className="numero">Monto total</th>
          <th className="numero">Promedio por orden</th>
        </tr>
      </thead>
      <tbody>
        {reporte.filas.map((f) => (
          <tr key={f.proveedorId}>
            <td>{f.proveedor}</td>
            <td className="numero">{formatearNumero(f.ordenesRecibidas)}</td>
            <td className="numero">{formatearNumero(f.unidades)}</td>
            <td className="numero">{formatearDinero(f.montoTotal, reporte.moneda)}</td>
            <td className="numero">{formatearDinero(f.montoPromedioPorOrden, reporte.moneda)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td>Total</td>
          <td className="numero">{formatearNumero(reporte.totalOrdenes)}</td>
          <td className="numero">{formatearNumero(reporte.totalUnidades)}</td>
          <td className="numero">{formatearDinero(reporte.montoTotal, reporte.moneda)}</td>
          <td />
        </tr>
      </tfoot>
    </Tabla>
  )
}
