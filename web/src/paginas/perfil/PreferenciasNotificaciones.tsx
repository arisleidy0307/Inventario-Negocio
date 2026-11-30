import { useEffect, useState } from 'react'
import { mensajeDeError } from '../../api/cliente'
import { guardarPreferencias, obtenerPreferencias } from '../../api/notificaciones'
import { Aviso } from '../../componentes/Aviso'
import { Cargando } from '../../componentes/Cargando'
import { Interruptor } from '../../componentes/Interruptor'
import { Recuadro } from '../../componentes/Recuadro'
import { useEnvio } from '../../utilidades/useEnvio'
import estilos from './Perfil.module.css'

export function PreferenciasNotificaciones() {
  const [correo, setCorreo] = useState<boolean | null>(null)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [guardado, setGuardado] = useState(false)
  const { enviando, enviar, error } = useEnvio()

  useEffect(() => {
    obtenerPreferencias()
      .then((p) => setCorreo(p.correo))
      .catch((e) => setErrorCarga(mensajeDeError(e)))
  }, [])

  async function alCambiar(activo: boolean) {
    setGuardado(false)
    const respuesta = await enviar(() => guardarPreferencias(activo))
    if (respuesta) {
      setCorreo(respuesta.correo)
      setGuardado(true)
    }
  }

  return (
    <Recuadro titulo="Notificaciones">
      {errorCarga && <Aviso tipo="error">{errorCarga}</Aviso>}
      {!errorCarga && correo === null && <Cargando texto="Cargando preferencias…" />}
      {correo !== null && (
        <>
          <Interruptor
            id="preferencia-correo"
            etiqueta="Recibir también por correo"
            activo={correo}
            onCambiar={alCambiar}
            deshabilitado={enviando}
          />
          <p className={estilos.nota}>
            La bandeja de notificaciones dentro del sistema siempre sigue activa. Los correos de tu cuenta (activación
            y recuperación de contraseña) se envían igual.
          </p>
        </>
      )}
      {error && <Aviso tipo="error">{error.message}</Aviso>}
      {guardado && (
        <Aviso tipo="exito" onCerrar={() => setGuardado(false)} duracion={3000}>
          Preferencia guardada.
        </Aviso>
      )}
    </Recuadro>
  )
}
