import { useState, type FormEvent } from 'react'
import { cotizarOrden } from '../../api/ordenes'
import type { Cotizacion, OrdenCompra } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { Boton } from '../../componentes/Boton'
import { Campo, Entrada, Selector } from '../../componentes/Campo'
import { formatearDinero, formatearFecha } from '../../utilidades/formato'
import { useEnvio } from '../../utilidades/useEnvio'
import estilos from './Ordenes.module.css'

const OTRA = 'otra'

/** Cotiza el total de la orden en otra moneda con ExchangeRate-API, a través de la API del proyecto. */
export function CotizacionOrden({ orden }: { orden: OrdenCompra }) {
  const { enviando, intentar, error } = useEnvio()
  const [opcion, setOpcion] = useState('USD')
  const [otra, setOtra] = useState('')
  const [cotizacion, setCotizacion] = useState<Cotizacion | null>(null)

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault()
    setCotizacion(null)
    const moneda = (opcion === OTRA ? otra : opcion).trim().toUpperCase()
    const resultado = await intentar(() => cotizarOrden(orden.id, moneda))
    if (resultado.ok) setCotizacion(resultado.valor)
  }

  return (
    <div className={estilos.cotizacion}>
      <form className={estilos.camposCotizacion} onSubmit={alEnviar} noValidate>
        <Campo id="moneda" etiqueta="Moneda">
          <Selector id="moneda" value={opcion} onChange={(e) => setOpcion(e.target.value)}>
            <option value="USD">USD · Dólar estadounidense</option>
            <option value="EUR">EUR · Euro</option>
            <option value={OTRA}>Otra…</option>
          </Selector>
        </Campo>
        {opcion === OTRA && (
          <Campo id="moneda-otra" etiqueta="Código de 3 letras">
            <Entrada id="moneda-otra" maxLength={3} value={otra} onChange={(e) => setOtra(e.target.value)} placeholder="CAD" />
          </Campo>
        )}
        <Boton type="submit" enviando={enviando} disabled={opcion === OTRA && otra.trim().length !== 3}>
          Cotizar
        </Boton>
      </form>

      {/* Sin clave o con la API externa caída responde 503: es un aviso, el resto del sistema sigue funcionando. */}
      {error && <Aviso tipo={error.estado === 503 ? 'aviso' : 'error'}>{error.message}</Aviso>}

      {cotizacion && (
        <dl className={estilos.resultadoCotizacion}>
          <dt>Total de la orden</dt>
          <dd>{formatearDinero(cotizacion.totalOrden, cotizacion.monedaOrden)}</dd>
          <dt>Tasa {cotizacion.monedaOrden} → {cotizacion.moneda}</dt>
          <dd>{cotizacion.tasa}</dd>
          <dt>Total en {cotizacion.moneda}</dt>
          <dd>
            <strong>{formatearDinero(cotizacion.totalConvertido, cotizacion.moneda)}</strong>
          </dd>
          <dt>Fecha de la tasa</dt>
          <dd>{formatearFecha(cotizacion.fechaTasa)}</dd>
          <dt>Fuente</dt>
          <dd>{cotizacion.fuente}</dd>
        </dl>
      )}
    </div>
  )
}
