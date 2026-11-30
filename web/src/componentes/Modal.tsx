import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import estilos from './Modal.module.css'

interface Props {
  titulo: string
  onCerrar: () => void
  children: ReactNode
  ancho?: 'normal' | 'amplio'
}

export function Modal({ titulo, onCerrar, children, ancho = 'normal' }: Props) {
  const idTitulo = useId()
  const caja = useRef<HTMLDivElement>(null)
  const alCerrar = useRef(onCerrar)
  useEffect(() => {
    alCerrar.current = onCerrar
  }, [onCerrar])

  // Al abrir: foco en el primer campo (o en la caja) y Escape para cerrar. Al cerrar, el foco vuelve a donde estaba.
  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null
    const primerCampo = caja.current?.querySelector<HTMLElement>('input, select, textarea')
    ;(primerCampo ?? caja.current)?.focus()

    const alPresionar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') alCerrar.current()
    }
    document.addEventListener('keydown', alPresionar)
    return () => {
      document.removeEventListener('keydown', alPresionar)
      anterior?.focus()
    }
  }, [])

  return (
    <div className={estilos.fondo} onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div
        ref={caja}
        className={`${estilos.caja} ${ancho === 'amplio' ? estilos.amplio : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
      >
        <header className={estilos.encabezado}>
          <h2 id={idTitulo}>{titulo}</h2>
          <button type="button" className={estilos.cerrar} onClick={onCerrar} aria-label="Cerrar">
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className={estilos.cuerpo}>{children}</div>
      </div>
    </div>
  )
}
