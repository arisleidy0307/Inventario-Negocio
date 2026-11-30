import type { ButtonHTMLAttributes } from 'react'
import estilos from './Boton.module.css'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: 'principal' | 'secundario' | 'peligro' | 'enlace'
  pequeno?: boolean
  /** Mientras se envía: el botón se desactiva para evitar el doble clic. */
  enviando?: boolean
}

export function Boton({ variante = 'secundario', pequeno, enviando, disabled, className, type, children, ...resto }: Props) {
  const clases = [estilos.boton, estilos[variante], pequeno ? estilos.pequeno : '', className ?? ''].join(' ').trim()
  return (
    <button type={type ?? 'button'} className={clases} disabled={disabled || enviando} aria-busy={enviando || undefined} {...resto}>
      {children}
    </button>
  )
}
