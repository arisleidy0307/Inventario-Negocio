import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { registrar } from '../../api/auth'
import { Aviso } from '../../componentes/Aviso'
import { Boton } from '../../componentes/Boton'
import { Campo, Entrada } from '../../componentes/Campo'
import { CamposContrasenaNueva } from '../../componentes/CamposContrasenaNueva'
import formulario from '../../componentes/Formulario.module.css'
import { MarcoPublico } from '../../componentes/MarcoPublico'
import { useEnvio } from '../../utilidades/useEnvio'
import { EnlacesAcceso } from './EnlacesAcceso'

export function Registro() {
  const { enviando, enviar, errorDe, mensajeGeneral } = useEnvio()
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [noCoinciden, setNoCoinciden] = useState(false)
  const [creada, setCreada] = useState(false)

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault()
    if (contrasena !== confirmacion) {
      setNoCoinciden(true)
      return
    }
    setNoCoinciden(false)
    const respuesta = await enviar(() => registrar(nombre.trim(), correo.trim(), contrasena))
    if (respuesta) setCreada(true)
  }

  if (creada) {
    return (
      <MarcoPublico titulo="Cuenta creada" pie={<EnlacesAcceso destinos={['inicio', 'reenviar']} />}>
        <Aviso tipo="exito">Cuenta creada. Revisa tu correo para activarla antes de iniciar sesión.</Aviso>
        <p className="texto-secundario">Si el correo no te llega o el enlace venció, puedes pedir otro.</p>
      </MarcoPublico>
    )
  }

  const general = mensajeGeneral(['nombre', 'correo', 'contrasena'])
  return (
    <MarcoPublico
      titulo="Crear cuenta"
      subtitulo="Las cuentas nuevas son de rol Estándar y se activan con el enlace que llega por correo."
      esquina={
        <>
          ¿Ya tienes cuenta? <Link to="/iniciar-sesion">Iniciar sesión</Link>
        </>
      }>
      {general && <Aviso tipo="error">{general}</Aviso>}
      <form className={formulario.formulario} onSubmit={alEnviar} noValidate>
        <Campo id="nombre" etiqueta="Nombre" error={errorDe('nombre')}>
          <Entrada
            id="nombre"
            autoComplete="name"
            maxLength={100}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            invalido={!!errorDe('nombre')}
            required
            autoFocus
          />
        </Campo>
        <Campo id="correo" etiqueta="Correo" error={errorDe('correo')}>
          <Entrada
            id="correo"
            type="email"
            autoComplete="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            invalido={!!errorDe('correo')}
            required
          />
        </Campo>
        <CamposContrasenaNueva
          etiqueta="Contraseña"
          errores={errorDe('contrasena')}
          contrasena={contrasena}
          confirmacion={confirmacion}
          onContrasena={setContrasena}
          onConfirmacion={setConfirmacion}
          noCoinciden={noCoinciden}
        />
        <div className={`${formulario.acciones} ${formulario.accionesAncho}`}>
          <Boton type="submit" variante="principal" enviando={enviando}>
            Crear cuenta
          </Boton>
        </div>
      </form>
    </MarcoPublico>
  )
}
