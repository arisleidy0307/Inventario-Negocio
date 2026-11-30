import { useState, type FormEvent } from 'react'
import { cambiarContrasena } from '../../api/auth'
import { Aviso } from '../../componentes/Aviso'
import { Boton } from '../../componentes/Boton'
import { Campo, Entrada } from '../../componentes/Campo'
import { CamposContrasenaNueva } from '../../componentes/CamposContrasenaNueva'
import formulario from '../../componentes/Formulario.module.css'
import { Recuadro } from '../../componentes/Recuadro'
import { useSesion } from '../../sesion/contexto'
import { useEnvio } from '../../utilidades/useEnvio'

export function CambioContrasena() {
  const { terminarSesion } = useSesion()
  const { enviando, enviar, errorDe, mensajeGeneral } = useEnvio()
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [noCoinciden, setNoCoinciden] = useState(false)

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault()
    if (nueva !== confirmacion) {
      setNoCoinciden(true)
      return
    }
    setNoCoinciden(false)
    const respuesta = await enviar(() => cambiarContrasena(actual, nueva))
    // La API cierra todas las sesiones al cambiar la contraseña (RF-CA-12): hay que volver a entrar.
    if (respuesta) terminarSesion(respuesta.mensaje)
  }

  const general = mensajeGeneral(['contrasenaActual', 'nuevaContrasena'])
  return (
    <Recuadro titulo="Cambiar contraseña" descripcion="Al guardarla se cierran todas tus sesiones, también esta.">
      <form className={formulario.formulario} onSubmit={alEnviar} noValidate>
        {general && <Aviso tipo="error">{general}</Aviso>}
        <Campo id="contrasena-actual" etiqueta="Contraseña actual" error={errorDe('contrasenaActual')}>
          <Entrada
            id="contrasena-actual"
            type="password"
            autoComplete="current-password"
            value={actual}
            onChange={(e) => setActual(e.target.value)}
            invalido={!!errorDe('contrasenaActual')}
            required
          />
        </Campo>
        <CamposContrasenaNueva
          errores={errorDe('nuevaContrasena')}
          contrasena={nueva}
          confirmacion={confirmacion}
          onContrasena={setNueva}
          onConfirmacion={setConfirmacion}
          noCoinciden={noCoinciden}
        />
        <div className={formulario.acciones}>
          <Boton type="submit" variante="principal" enviando={enviando}>
            Guardar contraseña
          </Boton>
        </div>
      </form>
    </Recuadro>
  )
}
