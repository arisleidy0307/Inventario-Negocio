import { useState, type FormEvent } from 'react'
import { crearSolicitud, listarOperacionesOtorgables } from '../../api/solicitudes'
import { Aviso } from '../../componentes/Aviso'
import { Boton } from '../../componentes/Boton'
import { AreaTexto, Campo, Selector } from '../../componentes/Campo'
import { Cargando } from '../../componentes/Cargando'
import formulario from '../../componentes/Formulario.module.css'
import { Modal } from '../../componentes/Modal'
import { useUsuario } from '../../sesion/contexto'
import { puede, type Operacion } from '../../sesion/permisos'
import { nombreOperacion } from '../../utilidades/etiquetas'
import { useDatos } from '../../utilidades/useDatos'
import { useEnvio } from '../../utilidades/useEnvio'

const MAXIMO_JUSTIFICACION = 500

interface Props {
  operacionInicial?: string
  onCerrar: () => void
  onCreada: () => void
}

export function ModalSolicitud({ operacionInicial, onCerrar, onCreada }: Props) {
  const usuario = useUsuario()
  const operaciones = useDatos(listarOperacionesOtorgables)
  // No se ofrece lo que el usuario ya tiene (la API lo rechazaría con 409).
  const disponibles = operaciones.datos?.filter((op) => !puede(usuario, op as Operacion))
  const { enviando, enviar, errorDe, mensajeGeneral } = useEnvio()
  const [operacion, setOperacion] = useState(operacionInicial ?? '')
  const [justificacion, setJustificacion] = useState('')

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault()
    const texto = justificacion.trim()
    const creada = await enviar(() => crearSolicitud(operacion, texto || null))
    if (creada) onCreada()
  }

  // El 409 («ya tienes ese permiso», «ya tienes una solicitud pendiente») llega como mensaje general.
  const general = mensajeGeneral(['operacion', 'justificacion'])
  return (
    <Modal titulo="Solicitar permiso" onCerrar={onCerrar}>
      {operaciones.cargando && <Cargando texto="Cargando operaciones…" />}
      {operaciones.error && <Aviso tipo="error">{operaciones.error}</Aviso>}
      {disponibles?.length === 0 && <Aviso tipo="info">Ya tienes todos los permisos que se pueden solicitar.</Aviso>}
      {disponibles && disponibles.length > 0 && (
        <form className={formulario.formulario} onSubmit={alEnviar} noValidate>
          <p className="texto-secundario">Un Administrador revisará tu solicitud. Si la aprueba, el permiso se aplica solo.</p>
          {general && <Aviso tipo="error">{general}</Aviso>}
          <Campo id="operacion" etiqueta="Permiso" error={errorDe('operacion')}>
            <Selector id="operacion" value={operacion} onChange={(e) => setOperacion(e.target.value)} required>
              <option value="">Elige un permiso…</option>
              {disponibles.map((op) => (
                <option key={op} value={op}>
                  {nombreOperacion(op)}
                </option>
              ))}
            </Selector>
          </Campo>
          <Campo
            id="justificacion"
            etiqueta="Justificación"
            opcional
            error={errorDe('justificacion')}
            ayuda={`${justificacion.length} de ${MAXIMO_JUSTIFICACION} caracteres`}
          >
            <AreaTexto
              id="justificacion"
              maxLength={MAXIMO_JUSTIFICACION}
              value={justificacion}
              onChange={(e) => setJustificacion(e.target.value)}
              aria-describedby="justificacion-ayuda"
            />
          </Campo>
          <div className={formulario.acciones}>
            <Boton onClick={onCerrar}>Volver</Boton>
            <Boton type="submit" variante="principal" enviando={enviando} disabled={!operacion}>
              Enviar solicitud
            </Boton>
          </div>
        </form>
      )}
    </Modal>
  )
}
