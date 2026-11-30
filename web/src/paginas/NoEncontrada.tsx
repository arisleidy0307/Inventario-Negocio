import { Link } from 'react-router-dom'
import { MarcoPublico } from '../componentes/MarcoPublico'

export function NoEncontrada() {
  return (
    <MarcoPublico titulo="Página no encontrada">
      <p>La dirección que abriste no existe en Stock Core.</p>
      <Link to="/">Ir al inicio</Link>
    </MarcoPublico>
  )
}
