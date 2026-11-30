import { Menu } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useSesion, useUsuario } from '../sesion/contexto'
import { nombreRol } from '../utilidades/etiquetas'
import { Boton } from './Boton'
import { Campana } from './Campana'
import { Insignia } from './Insignia'
import { seccionDeRuta } from './secciones'
import estilos from './BarraSuperior.module.css'

export function BarraSuperior({ onAlternarMenu }: { onAlternarMenu: () => void }) {
  const usuario = useUsuario()
  const { cerrarSesion } = useSesion()
  const { pathname } = useLocation()
  const titulo = seccionDeRuta(pathname)?.titulo ?? 'Stock Core'

  return (
    <header className={estilos.barra}>
      <button type="button" className={estilos.botonMenu} onClick={onAlternarMenu} aria-label="Mostrar u ocultar el menú">
        <Menu size={20} aria-hidden="true" />
      </button>
      <h1 className={estilos.titulo}>{titulo}</h1>
      <div className={estilos.usuario}>
        <Campana />
        <span className={estilos.nombre}>{usuario.nombre}</span>
        <Insignia>{nombreRol(usuario.rol)}</Insignia>
        <Boton pequeno onClick={cerrarSesion}>
          Cerrar sesión
        </Boton>
      </div>
    </header>
  )
}
