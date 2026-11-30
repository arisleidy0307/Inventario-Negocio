import { useState, type FormEvent } from 'react'
import type { RangoFechas } from '../../api/consultas'
import { reporteCompras, reporteSolicitudes } from '../../api/reportes'
import { Aviso } from '../../componentes/Aviso'
import { BarraAcciones } from '../../componentes/BarraAcciones'
import { Boton } from '../../componentes/Boton'
import { Cargando } from '../../componentes/Cargando'
import { FiltroFechas } from '../../componentes/FiltroFechas'
import pagina from '../../componentes/Pagina.module.css'
import { Recuadro } from '../../componentes/Recuadro'
import { useDatos } from '../../utilidades/useDatos'
import { ReporteComprasPorProveedor } from './ReporteComprasPorProveedor'
import { ReporteSolicitudesPorMes } from './ReporteSolicitudesPorMes'

const SIN_RANGO: RangoFechas = { desde: '', hasta: '' }

export function PaginaReportes() {
  // El rango que se edita y el que se consultó: los reportes solo cambian al pulsar «Consultar».
  const [borrador, setBorrador] = useState<RangoFechas>(SIN_RANGO)
  const [rango, setRango] = useState<RangoFechas>(SIN_RANGO)
  const clave = `${rango.desde}|${rango.hasta}`
  const solicitudes = useDatos(() => reporteSolicitudes(rango), clave)
  const compras = useDatos(() => reporteCompras(rango), clave)

  function consultar(evento: FormEvent) {
    evento.preventDefault()
    if (borrador.desde === rango.desde && borrador.hasta === rango.hasta) {
      solicitudes.recargar()
      compras.recargar()
    } else {
      setRango(borrador)
    }
  }

  // Los dos reportes validan las fechas igual; si las rechazan, basta un aviso.
  const errorFechas = solicitudes.error ?? compras.error
  const alcance = solicitudes.datos?.alcance ?? compras.datos?.alcance

  return (
    <div className={pagina.pagina}>
      <form onSubmit={consultar} noValidate>
        <BarraAcciones
          filtros={<FiltroFechas rango={borrador} onCambiar={setBorrador} />}
          acciones={
            <Boton type="submit" variante="principal">
              Consultar
            </Boton>
          }
        />
      </form>
      <p className="texto-secundario">
        Las fechas son inclusivas y en hora de República Dominicana. Sin fechas, el reporte cubre todo el historial.
        {alcance && ` Alcance: ${alcance}.`}
      </p>
      {/* Con un error no se muestran los resultados anteriores: no corresponderían al rango escrito. */}
      {errorFechas && <Aviso tipo="error">{errorFechas}</Aviso>}

      <Recuadro titulo="Solicitudes de permiso por mes y estado">
        {solicitudes.cargando && <Cargando texto="Calculando el reporte…" />}
        {!solicitudes.cargando && !errorFechas && solicitudes.datos && <ReporteSolicitudesPorMes reporte={solicitudes.datos} />}
      </Recuadro>

      <Recuadro titulo="Compras por proveedor" descripcion={compras.datos?.pregunta}>
        {compras.cargando && <Cargando texto="Calculando el reporte…" />}
        {!compras.cargando && !errorFechas && compras.datos && <ReporteComprasPorProveedor reporte={compras.datos} />}
      </Recuadro>
    </div>
  )
}
