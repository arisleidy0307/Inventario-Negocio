import { Boton } from '../../componentes/Boton'
import { Insignia } from '../../componentes/Insignia'
import { Recuadro } from '../../componentes/Recuadro'
import { useSesion, useUsuario } from '../../sesion/contexto'
import { nombreOperacion, nombreRol } from '../../utilidades/etiquetas'
import { CambioContrasena } from './CambioContrasena'
import { PreferenciasNotificaciones } from './PreferenciasNotificaciones'
import estilos from './Perfil.module.css'

export function Perfil() {
  const usuario = useUsuario()
  const { cerrarSesion } = useSesion()
  const permisos = usuario.permisos ?? []

  return (
    <div className={estilos.pagina}>
      <Recuadro titulo="Mis datos" acciones={<Boton onClick={cerrarSesion}>Cerrar sesión</Boton>}>
        <dl className={estilos.datos}>
          <dt>Nombre</dt>
          <dd>{usuario.nombre}</dd>
          <dt>Correo</dt>
          <dd>{usuario.correo}</dd>
          <dt>Rol</dt>
          <dd>
            <Insignia>{nombreRol(usuario.rol)}</Insignia>
          </dd>
          <dt>Permisos otorgados</dt>
          <dd>
            {usuario.rol === 'Administrador'
              ? 'Tu rol ya incluye todas las operaciones.'
              : permisos.length > 0
                ? permisos.map(nombreOperacion).join(', ')
                : 'Ninguno por ahora.'}
          </dd>
        </dl>
      </Recuadro>

      <div className={estilos.columnas}>
        <CambioContrasena />
        <PreferenciasNotificaciones />
      </div>
    </div>
  )
}
