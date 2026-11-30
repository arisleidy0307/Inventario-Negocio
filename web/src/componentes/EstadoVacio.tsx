import type { ReactNode } from 'react'
import estilos from './Estados.module.css'

export function EstadoVacio({ texto, children }: { texto: string; children?: ReactNode }) {
  return (
    <div className={estilos.vacio}>
      <p>{texto}</p>
      {children}
    </div>
  )
}
