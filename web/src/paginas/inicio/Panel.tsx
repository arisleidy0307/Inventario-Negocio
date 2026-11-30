import { Link } from 'react-router-dom'
import { listarCorreos } from '../../api/correos'
import { obtenerBandeja } from '../../api/notificaciones'
import { listarOrdenes } from '../../api/ordenes'
import { listarProductos } from '../../api/productos'
import { listarPendientes } from '../../api/solicitudes'
import type { EstadoOrden } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { Cargando } from '../../componentes/Cargando'
import { InsigniaEstado } from '../../componentes/Insignia'
import { Recuadro } from '../../componentes/Recuadro'
import { useUsuario } from '../../sesion/contexto'
import { esAdministrador } from '../../sesion/permisos'
import { formatearNumero } from '../../utilidades/formato'
import { useDatos } from '../../utilidades/useDatos'
import estilos from './Panel.module.css'

const ESTADOS: EstadoOrden[] = ['Borrador', 'Emitida', 'Recibida', 'Cancelada']
const SIN_DATOS = () => Promise.resolve(null)

export function Panel() {
  const usuario = useUsuario()
  const administrador = esAdministrador(usuario)
  const bandeja = useDatos(() => obtenerBandeja(true))
  // La lista de órdenes ya respeta el rol: el Estándar solo recibe las suyas.
  const ordenes = useDatos(listarOrdenes)
  const productos = useDatos(listarProductos)
  const pendientes = useDatos(administrador ? listarPendientes : SIN_DATOS)
  const fallidos = useDatos(administrador ? () => listarCorreos('Fallido') : SIN_DATOS)

  const porEstado = (estado: EstadoOrden) => ordenes.datos?.filter((o) => o.estado === estado).length ?? 0
  const sinStock = productos.datos?.filter((p) => p.activo && p.stock === 0) ?? []
  const error = bandeja.error ?? ordenes.error ?? productos.error ?? pendientes.error ?? fallidos.error

  return (
    <div className={estilos.panel}>
      <h2>Hola, {usuario.nombre}</h2>
      {error && <Aviso tipo="error">{error}</Aviso>}

      <div className={estilos.columnas}>
        <Recuadro titulo="Para atender">
          <ul className={estilos.resumen}>
            <Fila cantidad={bandeja.datos?.noLeidas} enlace="/notificaciones" texto="Notificaciones sin leer" />
            <Fila cantidad={porEstado('Borrador')} enlace="/ordenes" texto="Órdenes en Borrador" cargando={ordenes.cargando} />
            <Fila cantidad={porEstado('Emitida')} enlace="/ordenes" texto="Órdenes emitidas por recibir" cargando={ordenes.cargando} />
            {administrador && (
              <>
                <Fila cantidad={pendientes.datos?.length} enlace="/solicitudes/pendientes" texto="Solicitudes de permiso pendientes" />
                <Fila cantidad={fallidos.datos?.length} enlace="/correos" texto="Correos que no se pudieron enviar" />
              </>
            )}
          </ul>
        </Recuadro>

        <Recuadro titulo="Órdenes de compra por estado" descripcion={administrador ? 'De todos los usuarios.' : 'Las que creaste tú.'}>
          {ordenes.cargando && !ordenes.datos ? (
            <Cargando texto="Contando órdenes…" />
          ) : (
            <ul className={estilos.resumen}>
              {ESTADOS.map((estado) => (
                <li key={estado}>
                  <InsigniaEstado estado={estado} />
                  <span className="numero">{formatearNumero(porEstado(estado))}</span>
                </li>
              ))}
            </ul>
          )}
        </Recuadro>
      </div>

      <Recuadro titulo="Productos sin stock">
        {productos.cargando && !productos.datos && <Cargando texto="Revisando el inventario…" />}
        {productos.datos && sinStock.length === 0 && <p className="texto-secundario">Todos los productos tienen existencia.</p>}
        {sinStock.length > 0 && (
          <p>
            {sinStock
              .slice(0, 8)
              .map((p) => `${p.codigo} · ${p.nombre}`)
              .join(', ')}
            {sinStock.length > 8 && ` y ${sinStock.length - 8} más`}. <Link to="/productos">Ver productos</Link>
          </p>
        )}
      </Recuadro>
    </div>
  )
}

interface PropsFila {
  cantidad: number | undefined
  enlace: string
  texto: string
  cargando?: boolean
}

function Fila({ cantidad, enlace, texto, cargando }: PropsFila) {
  return (
    <li>
      <Link to={enlace}>{texto}</Link>
      <span className={`numero ${cantidad ? estilos.destacado : ''}`}>
        {cargando || cantidad === undefined ? '…' : formatearNumero(cantidad)}
      </span>
    </li>
  )
}
