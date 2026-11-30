import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { listarMisSolicitudes } from '../../api/solicitudes'
import type { SolicitudPermiso } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { BarraAcciones } from '../../componentes/BarraAcciones'
import { Boton } from '../../componentes/Boton'
import { Cargando } from '../../componentes/Cargando'
import { EstadoVacio } from '../../componentes/EstadoVacio'
import { InsigniaEstado } from '../../componentes/Insignia'
import pagina from '../../componentes/Pagina.module.css'
import { Tabla } from '../../componentes/Tabla'
import { useSesion, useUsuario } from '../../sesion/contexto'
import { esAdministrador } from '../../sesion/permisos'
import { nombreOperacion } from '../../utilidades/etiquetas'
import { formatearFecha } from '../../utilidades/formato'
import { useDatos } from '../../utilidades/useDatos'
import { ModalSolicitud } from './ModalSolicitud'

function fechaResolucion(s: SolicitudPermiso) {
  return s.fechaAplicacion ?? s.fechaAprobacion ?? s.fechaRechazo
}

export function MisSolicitudes() {
  const { recargarUsuario } = useSesion()
  const usuario = useUsuario()
  // El rol de Administrador ya incluye todas las operaciones: la API respondería «Ya tienes ese permiso».
  const puedePedir = !esAdministrador(usuario)
  const solicitudes = useDatos(listarMisSolicitudes)
  const [parametros, setParametros] = useSearchParams()
  const operacionPedida = parametros.get('operacion') ?? undefined
  const [modalAbierto, setModalAbierto] = useState(!!operacionPedida && puedePedir)
  const [exito, setExito] = useState<string | null>(null)

  // Una solicitud aprobada cambia los permisos del usuario: se vuelven a leer de /yo al entrar.
  useEffect(() => {
    recargarUsuario().catch(() => undefined)
  }, [recargarUsuario])

  function actualizar() {
    solicitudes.recargar()
    recargarUsuario().catch(() => undefined)
  }

  function cerrarModal() {
    setModalAbierto(false)
    if (operacionPedida) setParametros({}, { replace: true })
  }

  return (
    <div className={pagina.pagina}>
      {exito && (
        <Aviso tipo="exito" onCerrar={() => setExito(null)} duracion={4000}>
          {exito}
        </Aviso>
      )}
      {!puedePedir && <Aviso tipo="info">Tu rol de Administrador ya incluye todas las operaciones; no necesitas pedir permisos.</Aviso>}
      <BarraAcciones
        acciones={
          <>
            <Boton onClick={actualizar}>Actualizar</Boton>
            {puedePedir && (
              <Boton variante="principal" onClick={() => setModalAbierto(true)}>
                Solicitar permiso
              </Boton>
            )}
          </>
        }
      />

      {solicitudes.error && <Aviso tipo="error">{solicitudes.error}</Aviso>}
      {solicitudes.cargando && !solicitudes.datos && <Cargando texto="Cargando tus solicitudes…" />}
      {solicitudes.datos?.length === 0 && (
        <EstadoVacio texto="Todavía no has pedido ningún permiso." />
      )}
      {solicitudes.datos && solicitudes.datos.length > 0 && (
        <Tabla>
          <thead>
            <tr>
              <th>Número</th>
              <th>Permiso</th>
              <th>Estado</th>
              <th>Solicitada</th>
              <th>Resuelta</th>
              <th>Motivo del rechazo</th>
            </tr>
          </thead>
          <tbody>
            {solicitudes.datos.map((s) => (
              <tr key={s.id}>
                <td className="numero">{s.id}</td>
                <td>{nombreOperacion(s.operacion)}</td>
                <td>
                  <InsigniaEstado estado={s.estado} />
                </td>
                <td className="fecha">{formatearFecha(s.fechaSolicitud)}</td>
                <td className="fecha">{formatearFecha(fechaResolucion(s))}</td>
                <td>{s.motivoRechazo ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}

      {modalAbierto && (
        <ModalSolicitud
          operacionInicial={operacionPedida}
          onCerrar={cerrarModal}
          onCreada={() => {
            cerrarModal()
            setExito('Solicitud enviada. Un Administrador la revisará.')
            solicitudes.recargar()
          }}
        />
      )}
    </div>
  )
}
