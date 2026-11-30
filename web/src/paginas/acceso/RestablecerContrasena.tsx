import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { restablecerContrasena } from '../../api/auth'
import { Aviso } from '../../componentes/Aviso'
import { Boton } from '../../componentes/Boton'
import { Campo, Entrada } from '../../componentes/Campo'
import { CamposContrasenaNueva } from '../../componentes/CamposContrasenaNueva'
import formulario from '../../componentes/Formulario.module.css'
import { MarcoPublico } from '../../componentes/MarcoPublico'
import { useEnvio } from '../../utilidades/useEnvio'
import { EnlacesAcceso } from './EnlacesAcceso'

/** Sirve para la recuperación y para el restablecimiento que fuerza un Administrador: los dos mandan un código. */
export function RestablecerContrasena() {
  const navegar = useNavigate()
  const { enviando, enviar, errorDe, mensajeGeneral } = useEnvio()
  const [codigo, setCodigo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [noCoinciden, setNoCoinciden] = useState(false)

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault()
    if (contrasena !== confirmacion) {
      setNoCoinciden(true)
      return
    }
    setNoCoinciden(false)
    const respuesta = await enviar(() => restablecerContrasena(codigo.trim(), contrasena))
    if (respuesta) navegar('/iniciar-sesion', { replace: true, state: { aviso: respuesta.mensaje } })
  }

  const general = mensajeGeneral(['codigo', 'nuevaContrasena'])
  return (
    <MarcoPublico titulo="Restablecer contraseña" pie={<EnlacesAcceso destinos={['recuperar', 'inicio']} />}>
      <p className="texto-secundario">Pega el código que te llegó por correo y escribe tu contraseña nueva.</p>
      {general && <Aviso tipo="error">{general}</Aviso>}
      <form className={formulario.formulario} onSubmit={alEnviar} noValidate>
        <Campo id="codigo" etiqueta="Código" error={errorDe('codigo')}>
          <Entrada
            id="codigo"
            autoComplete="one-time-code"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            invalido={!!errorDe('codigo')}
            required
            autoFocus
          />
        </Campo>
        <CamposContrasenaNueva
          errores={errorDe('nuevaContrasena')}
          contrasena={contrasena}
          confirmacion={confirmacion}
          onContrasena={setContrasena}
          onConfirmacion={setConfirmacion}
          noCoinciden={noCoinciden}
        />
        <div className={`${formulario.acciones} ${formulario.accionesAncho}`}>
          <Boton type="submit" variante="principal" enviando={enviando}>
            Guardar contraseña
          </Boton>
        </div>
      </form>
    </MarcoPublico>
  )
}
