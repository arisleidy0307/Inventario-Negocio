import { useState } from 'react'
import { avisarCambioBandeja, marcarLeida, obtenerBandeja } from '../../api/notificaciones'
import { Aviso } from '../../componentes/Aviso'
import { BarraAcciones } from '../../componentes/BarraAcciones'
import { Boton } from '../../componentes/Boton'
import { Cargando } from '../../componentes/Cargando'
import { EstadoVacio } from '../../componentes/EstadoVacio'
import { Interruptor } from '../../componentes/Interruptor'
import pagina from '../../componentes/Pagina.module.css'
import { nombreTipoNotificacion } from '../../utilidades/etiquetas'
import { formatearFecha } from '../../utilidades/formato'
import { useDatos } from '../../utilidades/useDatos'
import { useEnvio } from '../../utilidades/useEnvio'
import estilos from './Notificaciones.module.css'

export function PaginaNotificaciones() {
  const [soloNoLeidas, setSoloNoLeidas] = useState(false)
  const bandeja = useDatos(() => obtenerBandeja(soloNoLeidas), String(soloNoLeidas))
  const { intentar, error } = useEnvio()
  const [marcando, setMarcando] = useState<number | null>(null)

  async function marcar(id: number) {
    setMarcando(id)
    const resultado = await intentar(() => marcarLeida(id))
    setMarcando(null)
    if (resultado.ok) {
      bandeja.recargar()
      avisarCambioBandeja()
    }
  }

  const notificaciones = bandeja.datos?.notificaciones ?? []
  return (
    <div className={pagina.pagina}>
      <BarraAcciones
        filtros={
          <Interruptor id="solo-no-leidas" etiqueta="Solo no leídas" activo={soloNoLeidas} onCambiar={setSoloNoLeidas} />
        }
        acciones={bandeja.datos && <span className="texto-secundario">{bandeja.datos.noLeidas} sin leer</span>}
      />
      {error && <Aviso tipo="error">{error.message}</Aviso>}
      {bandeja.error && <Aviso tipo="error">{bandeja.error}</Aviso>}
      {bandeja.cargando && !bandeja.datos && <Cargando texto="Cargando notificaciones…" />}
      {bandeja.datos && notificaciones.length === 0 && (
        <EstadoVacio texto={soloNoLeidas ? 'No tienes notificaciones sin leer.' : 'Todavía no tienes notificaciones.'} />
      )}
      {notificaciones.length > 0 && (
        <ul className={estilos.lista}>
          {notificaciones.map((n) => (
            <li key={n.id} className={`${estilos.notificacion} ${n.leida ? '' : estilos.noLeida}`}>
              <div className={estilos.contenido}>
                <p className={estilos.encabezado}>
                  <span className={estilos.titulo}>{n.titulo}</span>
                  <span className={estilos.tipo}>{nombreTipoNotificacion(n.tipo)}</span>
                </p>
                <p>{n.mensaje}</p>
                <p className={estilos.fecha}>
                  {formatearFecha(n.fecha)}
                  {n.leida && n.fechaLectura && ` · leída el ${formatearFecha(n.fechaLectura)}`}
                </p>
              </div>
              {!n.leida && (
                <Boton pequeno onClick={() => marcar(n.id)} enviando={marcando === n.id}>
                  Marcar como leída
                </Boton>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
