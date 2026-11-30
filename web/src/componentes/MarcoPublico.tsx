import type { ReactNode } from 'react'
import estilos from './MarcoPublico.module.css'

/** Tarjeta centrada para las páginas sin sesión: inicio de sesión, registro, recuperación. */
export function MarcoPublico({ titulo, children, pie }: { titulo: string; children: ReactNode; pie?: ReactNode }) {
  return (
    <div className={estilos.fondo}>
      <main className={estilos.tarjeta}>
        <p className={estilos.marca}>Stock Core</p>
        <h1 className={estilos.titulo}>{titulo}</h1>
        {children}
        {pie && <div className={estilos.pie}>{pie}</div>}
      </main>
    </div>
  )
}
