import { useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import estilos from './Campo.module.css'

interface PropsCampo {
  id: string
  etiqueta: string
  /** Mensajes de validación de la API o del formulario. */
  error?: string | string[]
  ayuda?: ReactNode
  opcional?: boolean
  /** Un enlace corto a la derecha de la etiqueta, como «¿Olvidaste tu contraseña?». */
  accion?: ReactNode
  children: ReactNode
}

export function Campo({ id, etiqueta, error, ayuda, opcional, accion, children }: PropsCampo) {
  const mensajes = Array.isArray(error) ? error : error ? [error] : []
  return (
    <div className={estilos.campo}>
      <div className={estilos.filaEtiqueta}>
        <label htmlFor={id} className={estilos.etiqueta}>
          {etiqueta}
          {opcional && <span className={estilos.opcional}> (opcional)</span>}
        </label>
        {accion && <span className={estilos.accion}>{accion}</span>}
      </div>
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

/** Campo de contraseña con un botón para verla mientras se escribe. */
export function EntradaContrasena({ invalido, className, ...resto }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & PropsControl) {
  const [visible, setVisible] = useState(false)
  return (
    <div className={estilos.conBoton}>
      <input
        type={visible ? 'text' : 'password'}
        className={`${estilos.control} ${className ?? ''}`}
        aria-invalid={invalido || undefined}
        {...resto}
      />
      <button
        type="button"
        className={estilos.botonInterno}
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
        title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      >
        {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
      </button>
    </div>
  )
}
