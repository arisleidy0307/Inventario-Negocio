import type { OrdenCompra } from '../../api/tipos'
import { formatearFecha } from '../../utilidades/formato'
import estilos from './Ordenes.module.css'

interface Paso {
  estado: string
  fecha: string | null
}

/**
 * El camino que siguió (o puede seguir) la orden. Solo dibuja transiciones que existen en la máquina de estados:
 * Borrador → Emitida → Recibida, o una cancelación desde Borrador o desde Emitida.
 */
function pasosDe(orden: OrdenCompra): Paso[] {
  const inicio: Paso = { estado: 'Borrador', fecha: orden.fechaCreacion }
  if (orden.estado === 'Cancelada') {
    const emitida: Paso[] = orden.fechaEmision ? [{ estado: 'Emitida', fecha: orden.fechaEmision }] : []
    return [inicio, ...emitida, { estado: 'Cancelada', fecha: orden.fechaCancelacion }]
  }
  return [inicio, { estado: 'Emitida', fecha: orden.fechaEmision }, { estado: 'Recibida', fecha: orden.fechaRecepcion }]
}

export function LineaTiempo({ orden }: { orden: OrdenCompra }) {
  const pasos = pasosDe(orden)
  const actual = pasos.findIndex((p) => p.estado === orden.estado)

  return (
    <ol className={estilos.lineaTiempo} aria-label="Ciclo de la orden">
      {pasos.map((paso, i) => {
        const situacion = i < actual ? estilos.hecho : i === actual ? estilos.actual : estilos.pendiente
        return (
          <li key={paso.estado} className={`${estilos.paso} ${situacion}`} aria-current={i === actual ? 'step' : undefined}>
            <span className={estilos.marca} aria-hidden="true" />
            <span className={estilos.nombrePaso}>{paso.estado}</span>
            <span className={estilos.fechaPaso}>{i <= actual ? formatearFecha(paso.fecha) : 'Pendiente'}</span>
          </li>
        )
      })}
    </ol>
  )
}
