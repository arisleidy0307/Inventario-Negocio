import { useState } from 'react'
import { listarProveedores } from '../../api/proveedores'
import { Aviso } from '../../componentes/Aviso'
import { BarraAcciones } from '../../componentes/BarraAcciones'
import { Boton } from '../../componentes/Boton'
import { Cargando } from '../../componentes/Cargando'
import { EstadoVacio } from '../../componentes/EstadoVacio'
import pagina from '../../componentes/Pagina.module.css'
import { Tabla } from '../../componentes/Tabla'
import { useUsuario } from '../../sesion/contexto'
import { puede } from '../../sesion/permisos'
import { useDatos } from '../../utilidades/useDatos'
import { ModalProveedor } from './ModalProveedor'

export function PaginaProveedores() {
  const usuario = useUsuario()
  const proveedores = useDatos(listarProveedores)
  const [creando, setCreando] = useState(false)
  const [exito, setExito] = useState<string | null>(null)

  return (
    <div className={pagina.pagina}>
      {exito && (
        <Aviso tipo="exito" onCerrar={() => setExito(null)} duracion={4000}>
          {exito}
        </Aviso>
      )}
      {puede(usuario, 'Proveedores.Crear') && (
        <BarraAcciones
          acciones={
            <Boton variante="principal" onClick={() => setCreando(true)}>
              Nuevo proveedor
            </Boton>
          }
        />
      )}

      {proveedores.error && <Aviso tipo="error">{proveedores.error}</Aviso>}
      {proveedores.cargando && !proveedores.datos && <Cargando texto="Cargando proveedores…" />}
      {proveedores.datos?.length === 0 && <EstadoVacio texto="Todavía no hay proveedores registrados." />}
      {proveedores.datos && proveedores.datos.length > 0 && (
        <Tabla>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Teléfono</th>
            </tr>
          </thead>
          <tbody>
            {proveedores.datos.map((p) => (
              <tr key={p.id}>
                <td>{p.nombre}</td>
                <td>{p.correo ?? '—'}</td>
                <td>{p.telefono ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}

      {creando && (
        <ModalProveedor
          onCerrar={() => setCreando(false)}
          onCreado={(proveedor) => {
            setCreando(false)
            setExito(`Proveedor ${proveedor.nombre} creado.`)
            proveedores.recargar()
          }}
        />
      )}
    </div>
  )
}
