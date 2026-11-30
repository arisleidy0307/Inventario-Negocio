import { NavLink } from 'react-router-dom'
import { useUsuario } from '../sesion/contexto'
import { puede } from '../sesion/permisos'
import { SECCIONES, type Seccion } from './secciones'
import estilos from './MenuLateral.module.css'

interface Grupo {
  nombre: string | null
  secciones: Seccion[]
}

export function MenuLateral({ abierto, onNavegar }: { abierto: boolean; onNavegar: () => void }) {
  const usuario = useUsuario()
  const visibles = SECCIONES.filter((s) => !s.operacion || puede(usuario, s.operacion))

  // Agrupa respetando el orden de SECCIONES.
  const grupos: Grupo[] = []
  for (const seccion of visibles) {
    const ultimo = grupos[grupos.length - 1]
    if (ultimo && ultimo.nombre === seccion.grupo) ultimo.secciones.push(seccion)
    else grupos.push({ nombre: seccion.grupo, secciones: [seccion] })
  }

  return (
    <nav className={`${estilos.menu} ${abierto ? estilos.abierto : ''}`} aria-label="Menú principal">
      <div className={estilos.marca}>Stock Core</div>
      {grupos.map((grupo) => (
        <div key={grupo.nombre ?? 'principal'} className={estilos.grupo}>
          {grupo.nombre && <p className={estilos.nombreGrupo}>{grupo.nombre}</p>}
          <ul>
            {grupo.secciones.map((s) => (
              <li key={s.ruta}>
                <NavLink
                  to={s.ruta}
                  // «Mis solicitudes» no debe quedar marcada estando en «Solicitudes pendientes».
                  end={s.ruta === '/' || s.ruta === '/solicitudes'}
                  className={({ isActive }) => `${estilos.enlace} ${isActive ? estilos.activo : ''}`}
                  onClick={onNavegar}
                >
                  {s.titulo}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}
