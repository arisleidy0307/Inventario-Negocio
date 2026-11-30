import { useState, type FormEvent, type ReactNode } from 'react'
import type { Mensaje } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { Boton } from '../../componentes/Boton'
import { Campo, Entrada } from '../../componentes/Campo'
import formulario from '../../componentes/Formulario.module.css'
import { useEnvio } from '../../utilidades/useEnvio'

interface Props {
  explicacion: ReactNode
  textoBoton: string
  enviarCorreo: (correo: string) => Promise<Mensaje>
}

/**
 * Pide un correo y muestra el mensaje de la API. La API responde lo mismo exista o no la cuenta
 * (RF-CA-09, RF-CA-17), así que aquí tampoco se distingue.
 */
export function FormularioCorreo({ explicacion, textoBoton, enviarCorreo }: Props) {
  const { enviando, enviar, errorDe, mensajeGeneral } = useEnvio()
  const [correo, setCorreo] = useState('')
  const [respuesta, setRespuesta] = useState<string | null>(null)

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault()
    const resultado = await enviar(() => enviarCorreo(correo.trim()))
    if (resultado) setRespuesta(resultado.mensaje)
  }

  if (respuesta) return <Aviso tipo="info">{respuesta}</Aviso>

  const general = mensajeGeneral(['correo'])
  return (
    <form className={formulario.formulario} onSubmit={alEnviar} noValidate>
      <p className="texto-secundario">{explicacion}</p>
      {general && <Aviso tipo="error">{general}</Aviso>}
      <Campo id="correo" etiqueta="Correo" error={errorDe('correo')}>
        <Entrada
          id="correo"
          type="email"
          autoComplete="email"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          invalido={!!errorDe('correo')}
          required
          autoFocus
        />
      </Campo>
      <div className={`${formulario.acciones} ${formulario.accionesAncho}`}>
        <Boton type="submit" variante="principal" enviando={enviando}>
          {textoBoton}
        </Boton>
      </div>
    </form>
  )
}
