import { Link } from 'react-router-dom'
import estilos from './Estados.module.css'

export function SinAcceso() {
  return (
    <div className={estilos.vacio}>
      <h2>No tienes acceso a esta sección</h2>
      <p>Tu rol no incluye esta opción. Si la necesitas, puedes pedir el permiso a un Administrador.</p>
      <Link to="/">Volver al inicio</Link>
    </div>
  )
}
