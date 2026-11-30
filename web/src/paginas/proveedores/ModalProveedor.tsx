import { useState, type FormEvent } from 'react'
import { crearProveedor } from '../../api/proveedores'
import type { Proveedor } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { Boton } from '../../componentes/Boton'
import { Campo, Entrada } from '../../componentes/Campo'
import formulario from '../../componentes/Formulario.module.css'
import { Modal } from '../../componentes/Modal'
import { useEnvio } from '../../utilidades/useEnvio'

export function ModalProveedor({ onCerrar, onCreado }: { onCerrar: () => void; onCreado: (proveedor: Proveedor) => void }) {
  const { enviando, enviar, errorDe, mensajeGeneral } = useEnvio()
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [telefono, setTelefono] = useState('')

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault()
    // Los opcionales vacíos van como null, no como texto vacío (la API validaría el formato del correo).
    const creado = await enviar(() => crearProveedor(nombre.trim(), correo.trim() || null, telefono.trim() || null))
    if (creado) onCreado(creado)
  }

  const general = mensajeGeneral(['nombre', 'correo', 'telefono'])
  return (
    <Modal titulo="Nuevo proveedor" onCerrar={onCerrar}>
      <form className={formulario.formulario} onSubmit={alEnviar} noValidate>
        {general && <Aviso tipo="error">{general}</Aviso>}
        <Campo id="nombre" etiqueta="Nombre" error={errorDe('nombre')}>
          <Entrada id="nombre" maxLength={150} value={nombre} onChange={(e) => setNombre(e.target.value)} invalido={!!errorDe('nombre')} />
        </Campo>
        <Campo id="correo" etiqueta="Correo" opcional error={errorDe('correo')}>
          <Entrada
            id="correo"
            type="email"
            maxLength={254}
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            invalido={!!errorDe('correo')}
          />
        </Campo>
        <Campo id="telefono" etiqueta="Teléfono" opcional error={errorDe('telefono')}>
          <Entrada
            id="telefono"
            type="tel"
            maxLength={30}
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            invalido={!!errorDe('telefono')}
          />
        </Campo>
        <div className={formulario.acciones}>
          <Boton onClick={onCerrar}>Volver</Boton>
          <Boton type="submit" variante="principal" enviando={enviando}>
            Guardar proveedor
          </Boton>
        </div>
      </form>
    </Modal>
  )
}
