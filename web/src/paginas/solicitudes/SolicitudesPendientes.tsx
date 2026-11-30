import { useState } from 'react'
import { aprobarSolicitud, listarPendientes, rechazarSolicitud } from '../../api/solicitudes'
import type { SolicitudPermiso } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { Boton } from '../../componentes/Boton'
import { AreaTexto, Campo } from '../../componentes/Campo'
import { Cargando } from '../../componentes/Cargando'
import { Confirmacion } from '../../componentes/Confirmacion'
import { EstadoVacio } from '../../componentes/EstadoVacio'
import pagina from '../../componentes/Pagina.module.css'
import { Tabla } from '../../componentes/Tabla'
import { useUsuario } from '../../sesion/contexto'
import { nombreOperacion } from '../../utilidades/etiquetas'
import { formatearFecha } from '../../utilidades/formato'
import { useDatos } from '../../utilidades/useDatos'
import { cambioAjeno, useEnvio } from '../../utilidades/useEnvio'

type Accion = { tipo: 'aprobar' | 'rechazar'; solicitud: SolicitudPermiso }

export function SolicitudesPendientes() {
  const usuario = useUsuario()
  const pendientes = useDatos(listarPendientes)
  const { enviando, intentar, error, limpiarError } = useEnvio()
  const [accion, setAccion] = useState<Accion | null>(null)
  const [motivo, setMotivo] = useState('')
  const [motivoVacio, setMotivoVacio] = useState(false)
  const [aviso, setAviso] = useState<{ tipo: 'exito' | 'error'; texto: string } | null>(null)

  function abrir(tipo: Accion['tipo'], solicitud: SolicitudPermiso) {
    limpiarError()
    setMotivo('')
    setMotivoVacio(false)
    setAccion({ tipo, solicitud })
  }

  async function confirmar() {
    if (!accion) return
    const { tipo, solicitud } = accion
    if (tipo === 'rechazar' && !motivo.trim()) {
      setMotivoVacio(true)
      return
    }
    const resultado = await intentar(() =>
      tipo === 'aprobar' ? aprobarSolicitud(solicitud.id) : rechazarSolicitud(solicitud.id, motivo.trim()),
    )
    if (resultado.ok) {
      setAccion(null)
      setAviso({
        tipo: 'exito',
        texto: tipo === 'aprobar' ? `Solicitud ${solicitud.id} aprobada: el permiso ya está aplicado.` : `Solicitud ${solicitud.id} rechazada.`,
      })
      pendientes.recargar()
    } else if (cambioAjeno(resultado.error)) {
      // Otro Administrador la resolvió antes: se muestra el mensaje de la API y se recarga la lista.
      setAccion(null)
      setAviso({ tipo: 'error', texto: resultado.error.message })
      pendientes.recargar()
    }
  }

  return (
    <div className={pagina.pagina}>
      {aviso && (
        <Aviso tipo={aviso.tipo} onCerrar={() => setAviso(null)} duracion={aviso.tipo === 'exito' ? 4000 : undefined}>
          {aviso.texto}
        </Aviso>
      )}
      {pendientes.error && <Aviso tipo="error">{pendientes.error}</Aviso>}
      {pendientes.cargando && !pendientes.datos && <Cargando texto="Cargando solicitudes pendientes…" />}
      {pendientes.datos?.length === 0 && <EstadoVacio texto="No hay solicitudes pendientes." />}
      {pendientes.datos && pendientes.datos.length > 0 && (
        <Tabla>
          <thead>
            <tr>
              <th>Número</th>
              <th>Solicitante</th>
              <th>Permiso</th>
              <th>Justificación</th>
              <th>Fecha</th>
              <th>
                <span className="solo-lectores">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {pendientes.datos.map((s) => (
              <tr key={s.id}>
                <td className="numero">{s.id}</td>
                <td>{s.solicitanteCorreo ?? `Usuario ${s.solicitanteId}`}</td>
                <td>{nombreOperacion(s.operacion)}</td>
                <td>{s.justificacion || '—'}</td>
                <td className="fecha">{formatearFecha(s.fechaSolicitud)}</td>
                <td>
                  {/* RF-GP-07: nadie resuelve su propia solicitud; la API también lo rechaza. */}
                  {s.solicitanteId === usuario.id ? (
                    <span className={pagina.notaFila}>Es tuya: la resuelve otro Administrador.</span>
                  ) : (
                    <div className={pagina.accionesFila}>
                      <Boton pequeno variante="peligro" onClick={() => abrir('rechazar', s)}>
                        Rechazar
                      </Boton>
                      <Boton pequeno variante="principal" onClick={() => abrir('aprobar', s)}>
                        Aprobar
                      </Boton>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}

      {accion?.tipo === 'aprobar' && (
        <Confirmacion
          titulo={`Aprobar la solicitud ${accion.solicitud.id}`}
          textoConfirmar="Aprobar"
          onConfirmar={confirmar}
          onCancelar={() => setAccion(null)}
          enviando={enviando}
          error={error?.message}
        >
          <p>
            {accion.solicitud.solicitanteCorreo} podrá <strong>{nombreOperacion(accion.solicitud.operacion).toLowerCase()}</strong>{' '}
            en cuanto la apruebes.
          </p>
        </Confirmacion>
      )}

      {accion?.tipo === 'rechazar' && (
        <Confirmacion
          titulo={`Rechazar la solicitud ${accion.solicitud.id}`}
          textoConfirmar="Rechazar"
          peligro
          onConfirmar={confirmar}
          onCancelar={() => setAccion(null)}
          enviando={enviando}
          error={error?.message}
        >
          <p>El solicitante recibirá el motivo en su notificación.</p>
          <Campo id="motivo" etiqueta="Motivo del rechazo" error={motivoVacio ? 'Escribe el motivo del rechazo.' : undefined}>
            <AreaTexto
              id="motivo"
              maxLength={500}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              invalido={motivoVacio}
              required
            />
          </Campo>
        </Confirmacion>
      )}
    </div>
  )
}
