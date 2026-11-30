import { useState } from 'react'
import { listarProductos } from '../../api/productos'
import type { Producto } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { BarraAcciones } from '../../componentes/BarraAcciones'
import { Boton } from '../../componentes/Boton'
import { Campo, Entrada } from '../../componentes/Campo'
import { Cargando } from '../../componentes/Cargando'
import { EstadoVacio } from '../../componentes/EstadoVacio'
import { Insignia } from '../../componentes/Insignia'
import pagina from '../../componentes/Pagina.module.css'
import { Tabla } from '../../componentes/Tabla'
import { useUsuario } from '../../sesion/contexto'
import { puede } from '../../sesion/permisos'
import { formatearDinero, formatearNumero } from '../../utilidades/formato'
import { useDatos } from '../../utilidades/useDatos'
import { ModalMovimientos } from './ModalMovimientos'
import { ModalProducto } from './ModalProducto'
import estilos from './Productos.module.css'

export function PaginaProductos() {
  const usuario = useUsuario()
  const productos = useDatos(listarProductos)
  const [busqueda, setBusqueda] = useState('')
  const [creando, setCreando] = useState(false)
  const [seleccionado, setSeleccionado] = useState<Producto | null>(null)
  const [exito, setExito] = useState<string | null>(null)

  const texto = busqueda.trim().toLowerCase()
  const visibles = (productos.datos ?? []).filter(
    (p) => !texto || p.codigo.toLowerCase().includes(texto) || p.nombre.toLowerCase().includes(texto),
  )

  return (
    <div className={pagina.pagina}>
      {exito && (
        <Aviso tipo="exito" onCerrar={() => setExito(null)} duracion={4000}>
          {exito}
        </Aviso>
      )}
      <BarraAcciones
        filtros={
          <Campo id="busqueda" etiqueta="Buscar por código o nombre">
            <Entrada id="busqueda" type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </Campo>
        }
        acciones={
          puede(usuario, 'Productos.Crear') && (
            <Boton variante="principal" onClick={() => setCreando(true)}>
              Nuevo producto
            </Boton>
          )
        }
      />

      {productos.error && <Aviso tipo="error">{productos.error}</Aviso>}
      {productos.cargando && !productos.datos && <Cargando texto="Cargando productos…" />}
      {productos.datos?.length === 0 && <EstadoVacio texto="Todavía no hay productos registrados." />}
      {productos.datos && productos.datos.length > 0 && visibles.length === 0 && (
        <EstadoVacio texto="No hay productos con ese código o nombre." />
      )}
      {visibles.length > 0 && (
        <Tabla>
          <thead>
            <tr>
              <th>Código</th>
              <th>Nombre</th>
              <th className="numero">Precio de costo</th>
              <th className="numero">Stock</th>
              <th>Estado</th>
              <th>
                <span className="solo-lectores">Movimientos</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((p) => (
              <tr key={p.id}>
                <td>{p.codigo}</td>
                <td>{p.nombre}</td>
                <td className="numero">{formatearDinero(p.precioCosto)}</td>
                <td className={`numero ${p.stock === 0 ? estilos.sinStock : ''}`}>{formatearNumero(p.stock)}</td>
                <td>{p.activo ? <Insignia tono="exito">Activo</Insignia> : <Insignia>Inactivo</Insignia>}</td>
                <td>
                  <div className={pagina.accionesFila}>
                    <Boton pequeno onClick={() => setSeleccionado(p)}>
                      Ver movimientos
                    </Boton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}

      {creando && (
        <ModalProducto
          onCerrar={() => setCreando(false)}
          onCreado={(producto) => {
            setCreando(false)
            setExito(`Producto ${producto.codigo} creado.`)
            productos.recargar()
          }}
        />
      )}
      {seleccionado && <ModalMovimientos producto={seleccionado} onCerrar={() => setSeleccionado(null)} />}
    </div>
  )
}
