import type { OrdenCompra } from '../../api/tipos'
import { EstadoVacio } from '../../componentes/EstadoVacio'
import { Tabla } from '../../componentes/Tabla'
import { formatearDinero, formatearNumero } from '../../utilidades/formato'

export function TablaDetalles({ orden }: { orden: OrdenCompra }) {
  if (orden.detalles.length === 0) {
    return <EstadoVacio texto="Esta orden todavía no tiene productos." />
  }

  return (
    <Tabla>
      <thead>
        <tr>
          <th>Producto</th>
          <th className="numero">Cantidad</th>
          <th className="numero">Costo unitario</th>
          <th className="numero">Subtotal</th>
        </tr>
      </thead>
      <tbody>
        {orden.detalles.map((d, i) => (
          <tr key={`${d.productoId}-${i}`}>
            <td>{d.producto ?? `Producto ${d.productoId}`}</td>
            <td className="numero">{formatearNumero(d.cantidad)}</td>
            <td className="numero">{formatearDinero(d.costoUnitario)}</td>
            <td className="numero">{formatearDinero(d.cantidad * d.costoUnitario)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td colSpan={3}>Total</td>
          {/* El total lo calcula la API; aquí solo se muestra. */}
          <td className="numero">{formatearDinero(orden.total)}</td>
        </tr>
      </tfoot>
    </Tabla>
  )
}
