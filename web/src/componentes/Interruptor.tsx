import estilos from './Interruptor.module.css'

interface Props {
  id: string
  etiqueta: string
  activo: boolean
  onCambiar: (activo: boolean) => void
  deshabilitado?: boolean
}

/** Casilla de verificación con forma de interruptor; sigue siendo un input real para el teclado y los lectores. */
export function Interruptor({ id, etiqueta, activo, onCambiar, deshabilitado }: Props) {
  return (
    <label htmlFor={id} className={estilos.interruptor}>
      <input
        id={id}
        type="checkbox"
        role="switch"
        className={estilos.casilla}
        checked={activo}
        disabled={deshabilitado}
        onChange={(e) => onCambiar(e.target.checked)}
      />
      <span className={estilos.pista} aria-hidden="true" />
      <span>{etiqueta}</span>
    </label>
  )
}
