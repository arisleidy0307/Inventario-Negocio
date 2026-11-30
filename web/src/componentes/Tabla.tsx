import type { ReactNode, TableHTMLAttributes } from 'react'
import estilos from './Tabla.module.css'

/** Tabla con el estilo común. Las páginas escriben su propio `thead` y `tbody`. */
export function Tabla({ children, className, ...resto }: TableHTMLAttributes<HTMLTableElement> & { children: ReactNode }) {
  return (
    <div className={estilos.contenedor}>
      <table className={`${estilos.tabla} ${className ?? ''}`} {...resto}>
        {children}
      </table>
    </div>
  )
}
