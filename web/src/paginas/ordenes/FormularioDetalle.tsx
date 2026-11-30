import { useState, type FormEvent } from 'react'
import { agregarDetalle } from '../../api/ordenes'
import { listarProductos } from '../../api/productos'
import type { OrdenCompra } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { Boton } from '../../componentes/Boton'
import { Campo, Entrada, Selector } from '../../componentes/Campo'
import { formatearDinero } from '../../utilidades/formato'
import { cambioAjeno, useEnvio } from '../../utilidades/useEnvio'
import { useDatos } from '../../utilidades/useDatos'
import estilos from './Ordenes.module.css'

interface Props {
  orden: OrdenCompra
  onAgregado: (orden: OrdenCompra) => void
  /** La orden cambió de estado mientras tanto (409): hay que recargarla. */
  onCambioAjeno: (mensaje: string) => void
}

export function FormularioDetalle({ orden, onAgregado, onCambioAjeno }: Props) {
  const productos = useDatos(listarProductos)
  const { enviando, intentar, errorDe, mensajeGeneral } = useEnvio()
  const [productoId, setProductoId] = useState('')
  const [cantidad, setCantidad] = useState('')
  const [costo, setCosto] = useState('')
  const [faltantes, setFaltantes] = useState<string[]>([])

  function elegirProducto(id: string) {
    setProductoId(id)
    // Se sugiere el precio de costo del producto; se puede cambiar.
    const producto = productos.datos?.find((p) => p.id === Number(id))
    if (producto) setCosto(String(producto.precioCosto))
  }

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault()
    // H-01: ningún campo vacío viaja como 0.
    const vacios = [!productoId && 'producto', !cantidad.trim() && 'cantidad', !costo.trim() && 'costo'].filter(Boolean) as string[]
    setFaltantes(vacios)
    if (vacios.length > 0) return

    const resultado = await intentar(() => agregarDetalle(orden.id, Number(productoId), Number(cantidad), Number(costo)))
    if (resultado.ok) {
      setProductoId('')
      setCantidad('')
      setCosto('')
      onAgregado(resultado.valor)
    } else if (cambioAjeno(resultado.error)) {
      onCambioAjeno(resultado.error.message)
    }
  }

  const error = (campo: string, nombreApi: string, texto: string) => (faltantes.includes(campo) ? texto : errorDe(nombreApi))
  const general = mensajeGeneral(['productoId', 'cantidad', 'costoUnitario'])

  return (
    <form className={estilos.formularioDetalle} onSubmit={alEnviar} noValidate>
      {general && <Aviso tipo="error">{general}</Aviso>}
      {productos.error && <Aviso tipo="error">{productos.error}</Aviso>}
      <div className={estilos.camposDetalle}>
        <Campo id="detalle-producto" etiqueta="Producto" error={error('producto', 'productoId', 'Elige un producto.')}>
          <Selector id="detalle-producto" value={productoId} onChange={(e) => elegirProducto(e.target.value)}>
            <option value="">{productos.cargando ? 'Cargando productos…' : 'Elige un producto…'}</option>
            {productos.datos?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.codigo} · {p.nombre} ({formatearDinero(p.precioCosto)})
              </option>
            ))}
          </Selector>
        </Campo>
        <Campo id="detalle-cantidad" etiqueta="Cantidad" error={error('cantidad', 'cantidad', 'Escribe la cantidad.')}>
          <Entrada
            id="detalle-cantidad"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
          />
        </Campo>
        <Campo id="detalle-costo" etiqueta="Costo unitario (DOP)" error={error('costo', 'costoUnitario', 'Escribe el costo (puede ser 0).')}>
          <Entrada
            id="detalle-costo"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={costo}
            onChange={(e) => setCosto(e.target.value)}
          />
        </Campo>
        <Boton type="submit" variante="principal" enviando={enviando} className={estilos.botonAgregar}>
          Agregar producto
        </Boton>
      </div>
    </form>
  )
}
