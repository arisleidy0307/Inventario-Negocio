import { AYUDA_CONTRASENA } from '../utilidades/etiquetas'
import { Campo, Entrada, EntradaContrasena } from './Campo'

interface Props {
  /** Errores de la API para la contraseña nueva (el campo se llama distinto en cada operación). */
  errores?: string[]
  contrasena: string
  confirmacion: string
  onContrasena: (valor: string) => void
  onConfirmacion: (valor: string) => void
  /** Se muestra después de intentar enviar con las dos contraseñas distintas. */
  noCoinciden: boolean
  etiqueta?: string
}

/** Contraseña nueva y su confirmación: registro, restablecimiento y cambio desde el perfil. */
export function CamposContrasenaNueva({
  errores,
  contrasena,
  confirmacion,
  onContrasena,
  onConfirmacion,
  noCoinciden,
  etiqueta = 'Contraseña nueva',
}: Props) {
  return (
    <>
      <Campo id="contrasena-nueva" etiqueta={etiqueta} error={errores} ayuda={AYUDA_CONTRASENA}>
        <EntradaContrasena
          id="contrasena-nueva"
          autoComplete="new-password"
          value={contrasena}
          onChange={(e) => onContrasena(e.target.value)}
          invalido={!!errores}
          aria-describedby="contrasena-nueva-ayuda"
          required
        />
      </Campo>
      <Campo id="contrasena-confirmacion" etiqueta="Confirma la contraseña" error={noCoinciden ? 'Las contraseñas no coinciden.' : undefined}>
        <Entrada
          id="contrasena-confirmacion"
          type="password"
          autoComplete="new-password"
          value={confirmacion}
          onChange={(e) => onConfirmacion(e.target.value)}
          invalido={noCoinciden}
          required
        />
      </Campo>
    </>
  )
}
