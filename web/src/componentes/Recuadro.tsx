import type { ReactNode } from 'react'
import estilos from './Recuadro.module.css'

interface Props {
  titulo?: string
  descripcion?: ReactNode
  /** Botones a la derecha del título. */
  acciones?: ReactNode
  children: ReactNode
}

/** Bloque blanco con borde que agrupa una parte de la página. */
export function Recuadro({ titulo, descripcion, acciones, children }: Props) {
  return (
    <section className={estilos.recuadro}>
      {(titulo || acciones) && (
        <header className={estilos.encabezado}>
          <div>
            {titulo && <h2>{titulo}</h2>}
            {descripcion && <p className={estilos.descripcion}>{descripcion}</p>}
          </div>
          {acciones && <div className={estilos.acciones}>{acciones}</div>}
        </header>
      )}
      <div className={estilos.cuerpo}>{children}</div>
    </section>
  )
}
