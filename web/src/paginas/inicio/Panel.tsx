import { useUsuario } from '../../sesion/contexto'
import { nombreRol } from '../../utilidades/etiquetas'
import estilos from './Panel.module.css'

export function Panel() {
  const usuario = useUsuario()

  return (
    <section className={estilos.panel}>
      <h2>Hola, {usuario.nombre}</h2>
      <p className="texto-secundario">
        Entraste como {nombreRol(usuario.rol)} con {usuario.correo}.
      </p>
    </section>
  )
}
