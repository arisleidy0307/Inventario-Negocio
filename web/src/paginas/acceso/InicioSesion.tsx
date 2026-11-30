import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Aviso } from '../../componentes/Aviso'
import { Boton } from '../../componentes/Boton'
import { Campo, Entrada, EntradaContrasena } from '../../componentes/Campo'
import { MarcoPublico } from '../../componentes/MarcoPublico'
import formulario from '../../componentes/Formulario.module.css'
import { useSesion } from '../../sesion/contexto'
import { useEnvio } from '../../utilidades/useEnvio'
import { EnlacesAcceso } from './EnlacesAcceso'

interface EstadoNavegacion {
  desde?: string
  aviso?: string
}

export function InicioSesion() {
  const { usuario, aviso, iniciarSesion, limpiarAviso } = useSesion()
  const navegar = useNavigate()
  const estado = (useLocation().state ?? {}) as EstadoNavegacion
  const { enviando, enviar, errorDe, mensajeGeneral } = useEnvio()
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')

  if (usuario) return <Navigate to={estado.desde ?? '/'} replace />

  const avisoPrevio = estado.aviso ?? aviso

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault()
    // 401, 403 y 423 traen su propio mensaje de la API (credenciales, cuenta sin activar, bloqueo).
    const listo = await enviar(async () => {
      await iniciarSesion(correo.trim(), contrasena)
      return true
    })
    if (listo) {
      limpiarAviso()
      navegar(estado.desde ?? '/', { replace: true })
    }
  }

  const general = mensajeGeneral(['correo', 'contrasena'])

  return (
    <MarcoPublico
      titulo="Iniciar sesión"
      subtitulo="Entra con el correo y la contraseña de tu cuenta."
      esquina={
        <>
          ¿No tienes cuenta? <Link to="/registro">Crear cuenta</Link>
        </>
      }
      pie={<EnlacesAcceso destinos={['reenviar']} />}
    >
      {avisoPrevio && !general && <Aviso tipo="info">{avisoPrevio}</Aviso>}
      {general && <Aviso tipo="error">{general}</Aviso>}
      <form className={formulario.formulario} onSubmit={alEnviar} noValidate>
        <Campo id="correo" etiqueta="Correo" error={errorDe('correo')}>
          <Entrada
            id="correo"
            type="email"
            autoComplete="username"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            invalido={!!errorDe('correo')}
            required
            autoFocus
          />
        </Campo>
        <Campo
          id="contrasena"
          etiqueta="Contraseña"
          error={errorDe('contrasena')}
          accion={<Link to="/recuperar-contrasena">¿La olvidaste?</Link>}
        >
          <EntradaContrasena
            id="contrasena"
            autoComplete="current-password"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            invalido={!!errorDe('contrasena')}
            required
          />
        </Campo>
        <div className={`${formulario.acciones} ${formulario.accionesAncho}`}>
          <Boton type="submit" variante="principal" enviando={enviando}>
            {enviando ? 'Entrando…' : 'Iniciar sesión'}
          </Boton>
        </div>
      </form>
    </MarcoPublico>
  )
}
