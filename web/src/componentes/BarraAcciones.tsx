import type { ReactNode } from 'react'
import estilos from './BarraAcciones.module.css'

/** Fila sobre una lista: filtros a la izquierda y acciones a la derecha. */
export function BarraAcciones({ filtros, acciones }: { filtros?: ReactNode; acciones?: ReactNode }) {
  return (
    <div className={estilos.barra}>
      <div className={estilos.filtros}>{filtros}</div>
      <div className={estilos.acciones}>{acciones}</div>
    </div>
  )
}
