import { Link } from 'react-router-dom'
import { listarMovimientos } from '../../api/productos'
import type { Producto } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { Cargando } from '../../componentes/Cargando'
import { EstadoVacio } from '../../componentes/EstadoVacio'
import { Modal } from '../../componentes/Modal'
import { Tabla } from '../../componentes/Tabla'
import { nombreMovimiento } from '../../utilidades/etiquetas'
import { formatearFecha, formatearNumero } from '../../utilidades/formato'
import { useDatos } from '../../utilidades/useDatos'

export function ModalMovimientos({ producto, onCerrar }: { producto: Producto; onCerrar: () => void }) {
  const movimientos = useDatos(() => listarMovimientos(producto.id), producto.id)

  return (
    <Modal titulo={`Movimientos de ${producto.codigo}: ${producto.nombre}`} onCerrar={onCerrar} ancho="amplio">
      <p className="texto-secundario">Stock actual: {formatearNumero(producto.stock)} unidades.</p>
      {movimientos.error && <Aviso tipo="error">{movimientos.error}</Aviso>}
      {movimientos.cargando && !movimientos.datos && <Cargando texto="Cargando movimientos…" />}
      {movimientos.datos?.length === 0 && <EstadoVacio texto="Este producto todavía no tiene movimientos de stock." />}
      {movimientos.datos && movimientos.datos.length > 0 && (
        <Tabla>
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Tipo</th>
              <th className="numero">Cantidad</th>
              <th>Orden de compra</th>
            </tr>
          </thead>
          <tbody>
            {movimientos.datos.map((m) => (
              <tr key={m.id}>
                <td className="fecha">{formatearFecha(m.fecha)}</td>
                <td>{nombreMovimiento(m.tipo)}</td>
                <td className="numero">{formatearNumero(m.cantidad)}</td>
                <td>{m.ordenCompraId ? <Link to={`/ordenes/${m.ordenCompraId}`}>Orden {m.ordenCompraId}</Link> : '—'}</td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}
    </Modal>
  )
}
