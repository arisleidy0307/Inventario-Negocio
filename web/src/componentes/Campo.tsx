import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import estilos from './Campo.module.css'

interface PropsCampo {
  id: string
  etiqueta: string
  /** Mensajes de validación de la API o del formulario. */
  error?: string | string[]
  ayuda?: ReactNode
  opcional?: boolean
  children: ReactNode
}

export function Campo({ id, etiqueta, error, ayuda, opcional, children }: PropsCampo) {
  const mensajes = Array.isArray(error) ? error : error ? [error] : []
  return (
    <div className={estilos.campo}>
      <label htmlFor={id} className={estilos.etiqueta}>
        {etiqueta}
        {opcional && <span className={estilos.opcional}> (opcional)</span>}
      </label>
      {children}
      {ayuda && mensajes.length === 0 && (
        <p id={`${id}-ayuda`} className={estilos.ayuda}>
          {ayuda}
        </p>
      )}
      {mensajes.map((mensaje) => (
        <p key={mensaje} id={`${id}-error`} className={estilos.error}>
          {mensaje}
        </p>
      ))}
    </div>
  )
}

interface PropsControl {
  invalido?: boolean
}

export function Entrada({ invalido, className, ...resto }: InputHTMLAttributes<HTMLInputElement> & PropsControl) {
  return <input className={`${estilos.control} ${className ?? ''}`} aria-invalid={invalido || undefined} {...resto} />
}

export function Selector({ invalido, className, ...resto }: SelectHTMLAttributes<HTMLSelectElement> & PropsControl) {
  return <select className={`${estilos.control} ${className ?? ''}`} aria-invalid={invalido || undefined} {...resto} />
}

export function AreaTexto({ invalido, className, ...resto }: TextareaHTMLAttributes<HTMLTextAreaElement> & PropsControl) {
  return (
    <textarea className={`${estilos.control} ${estilos.area} ${className ?? ''}`} aria-invalid={invalido || undefined} {...resto} />
  )
}
