import { Fragment, useState, type FormEvent } from 'react'
import { consultarAuditoria, type FiltrosAuditoria } from '../../api/auditoria'
import { listarUsuarios } from '../../api/usuarios'
import { Aviso } from '../../componentes/Aviso'
import { BarraAcciones } from '../../componentes/BarraAcciones'
import { Boton } from '../../componentes/Boton'
import { Campo, Selector } from '../../componentes/Campo'
import { Cargando } from '../../componentes/Cargando'
import { EstadoVacio } from '../../componentes/EstadoVacio'
import { FiltroFechas } from '../../componentes/FiltroFechas'
import pagina from '../../componentes/Pagina.module.css'
import { Tabla } from '../../componentes/Tabla'
import { ENTIDADES_AUDITORIA, nombreAccion, nombreEntidad } from '../../utilidades/etiquetas'
import { formatearFecha, formatearNumero } from '../../utilidades/formato'
import { useDatos } from '../../utilidades/useDatos'
import { CambioRegistro } from './CambioRegistro'
import estilos from './Auditoria.module.css'

const SIN_FILTROS: FiltrosAuditoria = { usuarioId: '', entidad: '', desde: '', hasta: '' }

/** Historial de auditoría: solo lectura. No existe ninguna operación para editarlo ni borrarlo (RF-AUD-06). */
export function PaginaAuditoria() {
  const usuarios = useDatos(listarUsuarios)
  const [borrador, setBorrador] = useState<FiltrosAuditoria>(SIN_FILTROS)
  const [filtros, setFiltros] = useState<FiltrosAuditoria>(SIN_FILTROS)
  const consulta = useDatos(() => consultarAuditoria(filtros), JSON.stringify(filtros))
  const [abierto, setAbierto] = useState<number | null>(null)

  function consultar(evento: FormEvent) {
    evento.preventDefault()
    setAbierto(null)
    if (JSON.stringify(borrador) === JSON.stringify(filtros)) consulta.recargar()
    else setFiltros(borrador)
  }

  // Con un error (por ejemplo, un rango de fechas inválido) no se muestran los registros de la consulta anterior.
  const datos = consulta.error ? undefined : consulta.datos
  return (
    <div className={pagina.pagina}>
      <form onSubmit={consultar} noValidate>
        <BarraAcciones
          filtros={
            <>
              <Campo id="filtro-usuario" etiqueta="Quién actuó">
                <Selector
                  id="filtro-usuario"
                  value={borrador.usuarioId}
                  onChange={(e) => setBorrador({ ...borrador, usuarioId: e.target.value })}
                >
                  <option value="">Todos</option>
                  {usuarios.datos?.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.correo}
                    </option>
                  ))}
                </Selector>
              </Campo>
              <Campo id="filtro-entidad" etiqueta="Entidad">
                <Selector id="filtro-entidad" value={borrador.entidad} onChange={(e) => setBorrador({ ...borrador, entidad: e.target.value })}>
                  <option value="">Todas</option>
                  {ENTIDADES_AUDITORIA.map((e) => (
                    <option key={e} value={e}>
                      {nombreEntidad(e)}
                    </option>
                  ))}
                </Selector>
              </Campo>
              <FiltroFechas rango={borrador} onCambiar={(rango) => setBorrador({ ...borrador, ...rango })} />
            </>
          }
          acciones={
            <Boton type="submit" variante="principal">
              Consultar
            </Boton>
          }
        />
      </form>

      {consulta.error && <Aviso tipo="error">{consulta.error}</Aviso>}
      {consulta.cargando && <Cargando texto="Consultando el historial…" />}
      {!consulta.cargando && datos && datos.mostrados < datos.total && (
        <p className="texto-secundario">
          Mostrando {formatearNumero(datos.mostrados)} de {formatearNumero(datos.total)} registros, los más nuevos. Usa los filtros
          para acotar.
        </p>
      )}
      {!consulta.cargando && datos?.registros.length === 0 && <EstadoVacio texto="No hay registros con esos filtros." />}
      {!consulta.cargando && datos && datos.registros.length > 0 && (
        <Tabla>
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Quién</th>
              <th>Acción</th>
              <th>Entidad</th>
              <th>
                <span className="solo-lectores">Detalle</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {datos.registros.map((r) => (
              <Fragment key={r.id}>
                <tr>
                  <td className="fecha">{formatearFecha(r.fecha)}</td>
                  <td>{r.usuario}</td>
                  <td>{nombreAccion(r.accion)}</td>
                  <td>
                    {nombreEntidad(r.entidad)} {r.entidadId}
                  </td>
                  <td>
                    <div className={pagina.accionesFila}>
                      <Boton pequeno variante="enlace" onClick={() => setAbierto(abierto === r.id ? null : r.id)} aria-expanded={abierto === r.id}>
                        {abierto === r.id ? 'Ocultar cambio' : 'Ver cambio'}
                      </Boton>
                    </div>
                  </td>
                </tr>
                {abierto === r.id && (
                  <tr className={estilos.filaCambio}>
                    <td colSpan={5}>
                      <CambioRegistro registro={r} />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </Tabla>
      )}
    </div>
  )
}
