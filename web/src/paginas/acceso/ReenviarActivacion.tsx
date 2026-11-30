import { reenviarActivacion } from '../../api/auth'
import { MarcoPublico } from '../../componentes/MarcoPublico'
import { EnlacesAcceso } from './EnlacesAcceso'
import { FormularioCorreo } from './FormularioCorreo'

export function ReenviarActivacion() {
  return (
    <MarcoPublico titulo="Reenviar activación" pie={<EnlacesAcceso destinos={['inicio']} />}>
      <FormularioCorreo
        explicacion="Si tu cuenta todavía no está activa, te enviaremos un enlace nuevo. El anterior deja de servir."
        textoBoton="Reenviar enlace"
        enviarCorreo={reenviarActivacion}
      />
    </MarcoPublico>
  )
}
