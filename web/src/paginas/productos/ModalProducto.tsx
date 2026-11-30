import { useState, type FormEvent } from 'react'
import { crearProducto } from '../../api/productos'
import type { Producto } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { Boton } from '../../componentes/Boton'
import { Campo, Entrada } from '../../componentes/Campo'
import formulario from '../../componentes/Formulario.module.css'
import { Modal } from '../../componentes/Modal'
import { useEnvio } from '../../utilidades/useEnvio'

export function ModalProducto({ onCerrar, onCreado }: { onCerrar: () => void; onCreado: (producto: Producto) => void }) {
  const { enviando, enviar, errorDe, mensajeGeneral } = useEnvio()
  const [codigo, setCodigo] = useState('')
  const [nombre, setNombre] = useState('')
  const [precio, setPrecio] = useState('')
  const [precioVacio, setPrecioVacio] = useState(false)

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault()
    // H-01: un precio vacío nunca se manda como 0. Si es 0, se escribe 0.
    if (precio.trim() === '') {
      setPrecioVacio(true)
      return
    }
    setPrecioVacio(false)
    const creado = await enviar(() => crearProducto(codigo.trim(), nombre.trim(), Number(precio)))
    if (creado) onCreado(creado)
  }

  const errorPrecio = precioVacio ? 'Escribe el precio de costo (puede ser 0).' : errorDe('precioCosto')
  const general = mensajeGeneral(['codigo', 'nombre', 'precioCosto'])
  return (
    <Modal titulo="Nuevo producto" onCerrar={onCerrar}>
      <form className={formulario.formulario} onSubmit={alEnviar} noValidate>
        {general && <Aviso tipo="error">{general}</Aviso>}
        <Campo id="codigo" etiqueta="Código" error={errorDe('codigo')}>
          <Entrada id="codigo" maxLength={30} value={codigo} onChange={(e) => setCodigo(e.target.value)} invalido={!!errorDe('codigo')} />
        </Campo>
        <Campo id="nombre" etiqueta="Nombre" error={errorDe('nombre')}>
          <Entrada id="nombre" maxLength={150} value={nombre} onChange={(e) => setNombre(e.target.value)} invalido={!!errorDe('nombre')} />
        </Campo>
        <Campo id="precio" etiqueta="Precio de costo (DOP)" error={errorPrecio}>
          <Entrada
            id="precio"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            invalido={!!errorPrecio}
          />
        </Campo>
        <div className={formulario.acciones}>
          <Boton onClick={onCerrar}>Volver</Boton>
          <Boton type="submit" variante="principal" enviando={enviando}>
            Guardar producto
          </Boton>
        </div>
      </form>
    </Modal>
  )
}
