import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { listarOrdenes } from '../../api/ordenes'
import type { EstadoOrden } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { BarraAcciones } from '../../componentes/BarraAcciones'
import { Boton } from '../../componentes/Boton'
import { Campo, Selector } from '../../componentes/Campo'
import { Cargando } from '../../componentes/Cargando'
import { EstadoVacio } from '../../componentes/EstadoVacio'
import { InsigniaEstado } from '../../componentes/Insignia'
import pagina from '../../componentes/Pagina.module.css'
import { Tabla } from '../../componentes/Tabla'
import { formatearDinero, formatearFecha } from '../../utilidades/formato'
import { useDatos } from '../../utilidades/useDatos'
import { useNombresUsuarios } from '../../utilidades/useNombresUsuarios'
import { ModalNuevaOrden } from './ModalNuevaOrden'

const ESTADOS: EstadoOrden[] = ['Borrador', 'Emitida', 'Recibida', 'Cancelada']

export function PaginaOrdenes() {
  const ordenes = useDatos(listarOrdenes)
  const nombreUsuario = useNombresUsuarios()
  const navegar = useNavigate()
  const [estado, setEstado] = useState<EstadoOrden | ''>('')
  const [creando, setCreando] = useState(false)

  const visibles = (ordenes.datos ?? []).filter((o) => !estado || o.estado === estado)

  return (
    <div className={pagina.pagina}>
      <BarraAcciones
        filtros={
          <Campo id="filtro-estado" etiqueta="Estado">
            <Selector id="filtro-estado" value={estado} onChange={(e) => setEstado(e.target.value as EstadoOrden | '')}>
              <option value="">Todos</option>
              {ESTADOS.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </Selector>
          </Campo>
        }
        acciones={
          <Boton variante="principal" onClick={() => setCreando(true)}>
            Nueva orden
          </Boton>
        }
      />

      {ordenes.error && <Aviso tipo="error">{ordenes.error}</Aviso>}
      {ordenes.cargando && !ordenes.datos && <Cargando texto="Cargando órdenes…" />}
      {ordenes.datos?.length === 0 && (
        <EstadoVacio texto="Todavía no hay órdenes de compra. Crea la primera.">
          <Boton variante="principal" onClick={() => setCreando(true)}>
            Nueva orden
          </Boton>
        </EstadoVacio>
      )}
      {ordenes.datos && ordenes.datos.length > 0 && visibles.length === 0 && (
        <EstadoVacio texto="No hay órdenes en ese estado." />
      )}
      {visibles.length > 0 && (
        <Tabla>
          <thead>
            <tr>
              <th>Número</th>
              <th>Proveedor</th>
              <th>Estado</th>
              <th className="numero">Total</th>
              <th>Creada</th>
              <th>Creada por</th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((o) => (
              <tr key={o.id}>
                <td>
                  <Link to={`/ordenes/${o.id}`}>Orden {o.id}</Link>
                </td>
                <td>{o.proveedor ?? `Proveedor ${o.proveedorId}`}</td>
                <td>
                  <InsigniaEstado estado={o.estado} />
                </td>
                <td className="numero">{formatearDinero(o.total)}</td>
                <td className="fecha">{formatearFecha(o.fechaCreacion)}</td>
                <td>{nombreUsuario(o.creadaPorUsuarioId)}</td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}

      {creando && <ModalNuevaOrden onCerrar={() => setCreando(false)} onCreada={(orden) => navegar(`/ordenes/${orden.id}`)} />}
    </div>
  )
}
