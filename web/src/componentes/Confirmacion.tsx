import type { FormEvent, ReactNode } from 'react'
import { Aviso } from './Aviso'
import formulario from './Formulario.module.css'
import { Boton } from './Boton'
import { Modal } from './Modal'

interface Props {
  titulo: string
  children: ReactNode
  textoConfirmar: string
  onConfirmar: () => void
  onCancelar: () => void
  enviando?: boolean
  /** Error de la API al intentar la acción (por ejemplo, un 409 porque otro usuario se adelantó). */
  error?: string | null
  peligro?: boolean
}

/** Pregunta antes de una acción importante o irreversible. Es un formulario: Enter confirma. */
export function Confirmacion({ titulo, children, textoConfirmar, onConfirmar, onCancelar, enviando, error, peligro }: Props) {
  function alEnviar(evento: FormEvent) {
    evento.preventDefault()
    onConfirmar()
  }

  return (
    <Modal titulo={titulo} onCerrar={onCancelar}>
      <form className={formulario.formulario} onSubmit={alEnviar} noValidate>
        {children}
        {error && <Aviso tipo="error">{error}</Aviso>}
        <div className={formulario.acciones}>
          <Boton onClick={onCancelar} disabled={enviando}>
            Volver
          </Boton>
          <Boton type="submit" variante={peligro ? 'peligro' : 'principal'} enviando={enviando}>
            {textoConfirmar}
          </Boton>
        </div>
      </form>
    </Modal>
  )
}
