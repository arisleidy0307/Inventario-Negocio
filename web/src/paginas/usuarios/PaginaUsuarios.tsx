import { useState } from 'react'
import type { UsuarioResumen } from '../../api/tipos'
import { listarUsuarios } from '../../api/usuarios'
import { Aviso } from '../../componentes/Aviso'
import { BarraAcciones } from '../../componentes/BarraAcciones'
import { Boton } from '../../componentes/Boton'
import { Campo, Entrada } from '../../componentes/Campo'
import { Cargando } from '../../componentes/Cargando'
import { EstadoVacio } from '../../componentes/EstadoVacio'
import { Insignia, InsigniaEstado } from '../../componentes/Insignia'
import pagina from '../../componentes/Pagina.module.css'
import { Tabla } from '../../componentes/Tabla'
import { useUsuario } from '../../sesion/contexto'
import { puede } from '../../sesion/permisos'
import { nombreRol } from '../../utilidades/etiquetas'
import { formatearFecha } from '../../utilidades/formato'
import { useDatos } from '../../utilidades/useDatos'
import { AccionUsuario, type TipoAccion } from './AccionUsuario'

export function PaginaUsuarios() {
  const yo = useUsuario()
  const usuarios = useDatos(listarUsuarios)
  const [busqueda, setBusqueda] = useState('')
  const [accion, setAccion] = useState<{ tipo: TipoAccion; usuario: UsuarioResumen } | null>(null)
  const [aviso, setAviso] = useState<{ tipo: 'exito' | 'error'; texto: string } | null>(null)

  // Un Estándar con el permiso Usuarios.Listar ve la lista en modo lectura.
  const administra = puede(yo, 'Usuarios.CambiarRol')
  const texto = busqueda.trim().toLowerCase()
  const visibles = (usuarios.datos ?? []).filter(
    (u) => !texto || u.nombre.toLowerCase().includes(texto) || u.correo.toLowerCase().includes(texto),
  )

  function terminar(tipo: 'exito' | 'error', mensaje: string) {
    setAccion(null)
    setAviso({ tipo, texto: mensaje })
    usuarios.recargar()
  }

  return (
    <div className={pagina.pagina}>
      {aviso && (
        <Aviso tipo={aviso.tipo} onCerrar={() => setAviso(null)} duracion={aviso.tipo === 'exito' ? 4000 : undefined}>
          {aviso.texto}
        </Aviso>
      )}
      {!administra && <Aviso tipo="info">Tienes el permiso de consultar usuarios. Los cambios los hace un Administrador.</Aviso>}
      <BarraAcciones
        filtros={
          <Campo id="busqueda" etiqueta="Buscar por nombre o correo">
            <Entrada id="busqueda" type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </Campo>
        }
      />

      {usuarios.error && <Aviso tipo="error">{usuarios.error}</Aviso>}
      {usuarios.cargando && !usuarios.datos && <Cargando texto="Cargando usuarios…" />}
      {usuarios.datos && visibles.length === 0 && <EstadoVacio texto="No hay usuarios con ese nombre o correo." />}
      {visibles.length > 0 && (
        <Tabla>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Rol</th>
              <th>Estado</th>
              <th>Creado</th>
              {administra && (
                <th>
                  <span className="solo-lectores">Acciones</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {visibles.map((u) => (
              <tr key={u.id}>
                <td>{u.nombre}</td>
                <td>{u.correo}</td>
                <td>
                  <Insignia>{nombreRol(u.rol)}</Insignia>
                </td>
                <td>
                  <InsigniaEstado estado={u.estado} />
                </td>
                <td className="fecha">{formatearFecha(u.fechaCreacion)}</td>
                {administra && (
                  <td>
                    {/* Sobre sí mismo la API responde 400: no se ofrece. */}
                    {u.id === yo.id ? (
                      <span className={pagina.notaFila}>Tu cuenta</span>
                    ) : (
                      <div className={pagina.accionesFila}>
                        <Boton pequeno onClick={() => setAccion({ tipo: 'rol', usuario: u })}>
                          Cambiar rol
                        </Boton>
                        {u.deshabilitado ? (
                          <Boton pequeno onClick={() => setAccion({ tipo: 'reactivar', usuario: u })}>
                            Reactivar
                          </Boton>
                        ) : (
                          <Boton pequeno variante="peligro" onClick={() => setAccion({ tipo: 'desactivar', usuario: u })}>
                            Desactivar
                          </Boton>
                        )}
                        <Boton pequeno onClick={() => setAccion({ tipo: 'forzar', usuario: u })}>
                          Forzar restablecimiento
                        </Boton>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}

      {accion && (
        <AccionUsuario
          tipo={accion.tipo}
          usuario={accion.usuario}
          onCerrar={() => setAccion(null)}
          onHecha={(mensaje) => terminar('exito', mensaje)}
          onCambioAjeno={(error) => terminar('error', error.message)}
        />
      )}
    </div>
  )
}
