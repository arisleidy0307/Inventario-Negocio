import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { crearOrden } from '../../api/ordenes'
import { listarProveedores } from '../../api/proveedores'
import type { OrdenCompra } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { Boton } from '../../componentes/Boton'
import { Campo, Selector } from '../../componentes/Campo'
import { Cargando } from '../../componentes/Cargando'
import formulario from '../../componentes/Formulario.module.css'
import { Modal } from '../../componentes/Modal'
import { useDatos } from '../../utilidades/useDatos'
import { useEnvio } from '../../utilidades/useEnvio'

export function ModalNuevaOrden({ onCerrar, onCreada }: { onCerrar: () => void; onCreada: (orden: OrdenCompra) => void }) {
  const proveedores = useDatos(listarProveedores)
  const { enviando, enviar, errorDe, mensajeGeneral } = useEnvio()
  const [proveedorId, setProveedorId] = useState('')

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault()
    const creada = await enviar(() => crearOrden(Number(proveedorId)))
    if (creada) onCreada(creada)
  }

  const general = mensajeGeneral(['proveedorId'])
  return (
    <Modal titulo="Nueva orden de compra" onCerrar={onCerrar}>
      {proveedores.cargando && <Cargando texto="Cargando proveedores…" />}
      {proveedores.error && <Aviso tipo="error">{proveedores.error}</Aviso>}
      {proveedores.datos?.length === 0 && (
        <Aviso tipo="info">
          No hay proveedores registrados. Primero hay que crear uno en <Link to="/proveedores">Proveedores</Link>.
        </Aviso>
      )}
      {proveedores.datos && proveedores.datos.length > 0 && (
        <form className={formulario.formulario} onSubmit={alEnviar} noValidate>
          <p className="texto-secundario">La orden nace en Borrador. Después le agregas los productos.</p>
          {general && <Aviso tipo="error">{general}</Aviso>}
          <Campo id="proveedor" etiqueta="Proveedor" error={errorDe('proveedorId')}>
            <Selector id="proveedor" value={proveedorId} onChange={(e) => setProveedorId(e.target.value)}>
              <option value="">Elige un proveedor…</option>
              {proveedores.datos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </Selector>
          </Campo>
          <div className={formulario.acciones}>
            <Boton onClick={onCerrar}>Volver</Boton>
            <Boton type="submit" variante="principal" enviando={enviando} disabled={!proveedorId}>
              Crear orden
            </Boton>
          </div>
        </form>
      )}
    </Modal>
  )
}
