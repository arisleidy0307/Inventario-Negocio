import type { RangoFechas } from '../api/consultas'
import { Campo, Entrada } from './Campo'

interface Props {
  rango: RangoFechas
  onCambiar: (rango: RangoFechas) => void
}

/**
 * Desde y hasta, los dos opcionales e inclusivos, en hora de RD. El `input type="date"` ya da el formato
 * `AAAA-MM-DD` que espera la API; si `desde` es posterior a `hasta`, la API responde 400 con su mensaje.
 */
export function FiltroFechas({ rango, onCambiar }: Props) {
  return (
    <>
      <Campo id="filtro-desde" etiqueta="Desde">
        <Entrada id="filtro-desde" type="date" value={rango.desde} onChange={(e) => onCambiar({ ...rango, desde: e.target.value })} />
      </Campo>
      <Campo id="filtro-hasta" etiqueta="Hasta">
        <Entrada id="filtro-hasta" type="date" value={rango.hasta} onChange={(e) => onCambiar({ ...rango, hasta: e.target.value })} />
      </Campo>
    </>
  )
}
