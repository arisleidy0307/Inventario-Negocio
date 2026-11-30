import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'
import estilos from './Aviso.module.css'

interface Props {
  tipo: 'error' | 'exito' | 'aviso' | 'info'
  children: ReactNode
  onCerrar?: () => void
  /** Si se indica, el aviso se cierra solo después de esos milisegundos. */
  duracion?: number
}

export function Aviso({ tipo, children, onCerrar, duracion }: Props) {
  useEffect(() => {
    if (!duracion || !onCerrar) return
    const temporizador = setTimeout(onCerrar, duracion)
    return () => clearTimeout(temporizador)
  }, [duracion, onCerrar])

  return (
    <div className={`${estilos.caja} ${estilos[tipo]}`} role={tipo === 'error' ? 'alert' : 'status'}>
      <div className={estilos.texto}>{children}</div>
      {onCerrar && (
        <button type="button" className={estilos.cerrar} onClick={onCerrar} aria-label="Cerrar aviso">
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
