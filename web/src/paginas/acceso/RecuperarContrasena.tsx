import { recuperarContrasena } from '../../api/auth'
import { MarcoPublico } from '../../componentes/MarcoPublico'
import { EnlacesAcceso } from './EnlacesAcceso'
import { FormularioCorreo } from './FormularioCorreo'

export function RecuperarContrasena() {
  return (
    <MarcoPublico titulo="Recuperar contraseña" pie={<EnlacesAcceso destinos={['restablecer', 'inicio']} />}>
      <FormularioCorreo
        explicacion="Escribe el correo de tu cuenta. Te enviaremos un código para definir una contraseña nueva."
        textoBoton="Enviar código"
        enviarCorreo={recuperarContrasena}
      />
    </MarcoPublico>
  )
}
