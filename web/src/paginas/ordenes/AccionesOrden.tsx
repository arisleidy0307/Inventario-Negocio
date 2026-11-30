import { Link } from 'react-router-dom'
import type { OrdenCompra, UsuarioActual } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { Boton } from '../../componentes/Boton'
import { puede } from '../../sesion/permisos'
import estilos from './Ordenes.module.css'

export type AccionOrden = 'emitir' | 'recibir' | 'cancelar'

interface Props {
  orden: OrdenCompra
  usuario: UsuarioActual
  onAccion: (accion: AccionOrden) => void
}

/**
 * Botones de transición según el estado y el rol. Es solo lo que se ofrece: la máquina de estados y la autorización
 * están en la API, que responde 409 o 403 si algo no corresponde (RD-04, RD-06).
 */
export function AccionesOrden({ orden, usuario, onAccion }: Props) {
  if (orden.estado === 'Recibida' || orden.estado === 'Cancelada') return null

  if (orden.estado === 'Borrador') {
    const sinDetalles = orden.detalles.length === 0
    const puedeEmitir = puede(usuario, 'Ordenes.Emitir')
    const puedeCancelar = puede(usuario, 'Ordenes.Cancelar')
    if (!puedeEmitir && !puedeCancelar) {
      return <p className="texto-secundario">Cuando tenga sus productos, un Administrador la emite.</p>
    }
    return (
      <div className={estilos.acciones}>
        {puedeEmitir && sinDetalles && <span className={estilos.explicacion}>Para emitirla, agrega al menos un producto.</span>}
        {puedeCancelar && (
          <Boton variante="peligro" onClick={() => onAccion('cancelar')}>
            Cancelar orden
          </Boton>
        )}
        {puedeEmitir && (
          <Boton variante="principal" onClick={() => onAccion('emitir')} disabled={sinDetalles}>
            Emitir orden
          </Boton>
        )}
      </div>
    )
  }

  // Emitida
  const puedeRecibir = puede(usuario, 'Ordenes.Recibir')
  return (
    <div className={estilos.acciones}>
      {!puedeRecibir && (
        <Aviso tipo="info">
          Para recibir órdenes necesitas el permiso Ordenes.Recibir.{' '}
          <Link to="/solicitudes?operacion=Ordenes.Recibir">Solicitarlo</Link>
        </Aviso>
      )}
      {puede(usuario, 'Ordenes.Cancelar') && (
        <Boton variante="peligro" onClick={() => onAccion('cancelar')}>
          Cancelar orden
        </Boton>
      )}
      {puedeRecibir && (
        <Boton variante="principal" onClick={() => onAccion('recibir')}>
          Recibir mercancía
        </Boton>
      )}
    </div>
  )
}
