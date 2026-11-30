import { useState } from 'react'
import { listarCorreos } from '../../api/correos'
import type { EstadoCorreo } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { BarraAcciones } from '../../componentes/BarraAcciones'
import { Boton } from '../../componentes/Boton'
import { Campo, Selector } from '../../componentes/Campo'
import { Cargando } from '../../componentes/Cargando'
import { EstadoVacio } from '../../componentes/EstadoVacio'
import { InsigniaEstado } from '../../componentes/Insignia'
import pagina from '../../componentes/Pagina.module.css'
import { Tabla } from '../../componentes/Tabla'
import { formatearFecha } from '../../utilidades/formato'
import { useDatos } from '../../utilidades/useDatos'

const ESTADOS: EstadoCorreo[] = ['Pendiente', 'Enviado', 'Fallido']

export function PaginaCorreos() {
  const [estado, setEstado] = useState<EstadoCorreo | ''>('')
  const correos = useDatos(() => listarCorreos(estado), estado)

  return (
    <div className={pagina.pagina}>
      <Aviso tipo="info">El envío lo hace el proceso enviador; esta vista solo consulta la cola. Muestra hasta 500 correos, los más nuevos.</Aviso>
      <BarraAcciones
        filtros={
          <Campo id="filtro-estado" etiqueta="Estado">
            <Selector id="filtro-estado" value={estado} onChange={(e) => setEstado(e.target.value as EstadoCorreo | '')}>
              <option value="">Todos</option>
              {ESTADOS.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </Selector>
          </Campo>
        }
        acciones={<Boton onClick={correos.recargar}>Actualizar</Boton>}
      />

      {correos.error && <Aviso tipo="error">{correos.error}</Aviso>}
      {correos.cargando && !correos.datos && <Cargando texto="Cargando la cola de correos…" />}
      {correos.datos?.length === 0 && <EstadoVacio texto={estado ? `No hay correos en estado ${estado}.` : 'La cola está vacía.'} />}
      {correos.datos && correos.datos.length > 0 && (
        <Tabla>
          <thead>
            <tr>
              <th className="numero">Número</th>
              <th>Destinatario</th>
              <th>Asunto</th>
              <th>Estado</th>
              <th className="numero">Intentos</th>
              <th>Creado</th>
              <th>Último intento</th>
              <th>Enviado</th>
              <th>Último error</th>
            </tr>
          </thead>
          <tbody>
            {correos.datos.map((c) => (
              <tr key={c.id}>
                <td className="numero">{c.id}</td>
                <td>{c.destinatario}</td>
                <td className={pagina.recortado} title={c.asunto}>
                  {c.asunto}
                </td>
                <td>
                  <InsigniaEstado estado={c.estado} />
                </td>
                <td className="numero">{c.intentos}</td>
                <td className="fecha">{formatearFecha(c.fechaCreacion)}</td>
                <td className="fecha">{formatearFecha(c.fechaUltimoIntento)}</td>
                <td className="fecha">{formatearFecha(c.fechaEnvio)}</td>
                {/* El error se recorta; el texto completo aparece al pasar el cursor. */}
                <td className={pagina.recortado} title={c.ultimoError ?? undefined}>
                  {c.ultimoError ?? '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}
    </div>
  )
}
