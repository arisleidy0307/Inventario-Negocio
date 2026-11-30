import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { obtenerOrden } from '../../api/ordenes'
import type { OrdenCompra } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { Cargando } from '../../componentes/Cargando'
import { InsigniaEstado } from '../../componentes/Insignia'
import pagina from '../../componentes/Pagina.module.css'
import { Recuadro } from '../../componentes/Recuadro'
import { useUsuario } from '../../sesion/contexto'
import { esAdministrador } from '../../sesion/permisos'
import { formatearFecha } from '../../utilidades/formato'
import { useDatos } from '../../utilidades/useDatos'
import { useNombresUsuarios } from '../../utilidades/useNombresUsuarios'
import { AccionesOrden, type AccionOrden } from './AccionesOrden'
import { ConfirmarAccionOrden } from './ConfirmarAccionOrden'
import { CotizacionOrden } from './CotizacionOrden'
import { FormularioDetalle } from './FormularioDetalle'
import { LineaTiempo } from './LineaTiempo'
import { TablaDetalles } from './TablaDetalles'
import estilos from './Ordenes.module.css'

type Mensaje = { tipo: 'exito' | 'error'; texto: string }

export function DetalleOrden() {
  const id = Number(useParams().id)
  const orden = useDatos(() => obtenerOrden(id), id)
  if (!Number.isInteger(id) || id <= 0) return <Aviso tipo="error">La dirección no corresponde a ninguna orden.</Aviso>
  if (orden.error && !orden.datos) return <ErrorCarga mensaje={orden.error} />
  if (!orden.datos) return <Cargando texto="Cargando la orden…" />
  return <VistaOrden orden={orden.datos} onActualizada={orden.setDatos} onRecargar={orden.recargar} />
}

function ErrorCarga({ mensaje }: { mensaje: string }) {
  return (
    <div className={pagina.pagina}>
      <Aviso tipo="error">{mensaje}</Aviso>
      <Link to="/ordenes">Volver a las órdenes de compra</Link>
    </div>
  )
}

interface PropsVista {
  orden: OrdenCompra
  onActualizada: (orden: OrdenCompra) => void
  onRecargar: () => void
}

function VistaOrden({ orden, onActualizada, onRecargar }: PropsVista) {
  const usuario = useUsuario()
  const nombreUsuario = useNombresUsuarios()
  const [accion, setAccion] = useState<AccionOrden | null>(null)
  const [mensaje, setMensaje] = useState<Mensaje | null>(null)

  // Solo quien creó la orden o un Administrador agrega productos, y solo en Borrador.
  const puedeAgregar = orden.estado === 'Borrador' && (orden.creadaPorUsuarioId === usuario.id || esAdministrador(usuario))

  // Un 409 significa que la orden cambió mientras tanto: se muestra el mensaje de la API y se vuelve a cargar.
  function cambioAjeno(texto: string) {
    setAccion(null)
    setMensaje({ tipo: 'error', texto })
    onRecargar()
  }

  return (
    <div className={pagina.pagina}>
      <Link to="/ordenes">Volver a las órdenes de compra</Link>
      {mensaje && (
        <Aviso tipo={mensaje.tipo} onCerrar={() => setMensaje(null)} duracion={mensaje.tipo === 'exito' ? 4000 : undefined}>
          {mensaje.texto}
        </Aviso>
      )}

      <Recuadro
        titulo={`Orden ${orden.id}`}
        descripcion={orden.proveedor ?? `Proveedor ${orden.proveedorId}`}
        acciones={<InsigniaEstado estado={orden.estado} />}
      >
        <LineaTiempo orden={orden} />
        <dl className={estilos.datosOrden}>
          <dt>Creada por</dt>
          <dd>{nombreUsuario(orden.creadaPorUsuarioId)}</dd>
          <dt>Creada</dt>
          <dd>{formatearFecha(orden.fechaCreacion)}</dd>
          {orden.recibidaPorUsuarioId && (
            <>
              <dt>Recibida por</dt>
              <dd>{nombreUsuario(orden.recibidaPorUsuarioId)}</dd>
            </>
          )}
          {orden.motivoCancelacion && (
            <>
              <dt>Motivo de la cancelación</dt>
              <dd>{orden.motivoCancelacion}</dd>
            </>
          )}
        </dl>
        <AccionesOrden orden={orden} usuario={usuario} onAccion={setAccion} />
      </Recuadro>

      <Recuadro titulo="Productos">
        <TablaDetalles orden={orden} />
        {puedeAgregar && (
          <FormularioDetalle
            orden={orden}
            onAgregado={(actualizada) => {
              setMensaje(null)
              onActualizada(actualizada)
            }}
            onCambioAjeno={cambioAjeno}
          />
        )}
      </Recuadro>

      <Recuadro titulo="Cotizar en otra moneda" descripcion="El total se convierte con la tasa del día de ExchangeRate-API.">
        <CotizacionOrden orden={orden} />
      </Recuadro>

      {accion && (
        <ConfirmarAccionOrden
          accion={accion}
          orden={orden}
          onCerrar={() => setAccion(null)}
          onHecha={(actualizada, texto) => {
            setAccion(null)
            setMensaje({ tipo: 'exito', texto })
            onActualizada(actualizada)
          }}
          onCambioAjeno={(error) => cambioAjeno(error.message)}
        />
      )}
    </div>
  )
}
