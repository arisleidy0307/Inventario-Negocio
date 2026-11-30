import estilos from './Estados.module.css'

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <p className={estilos.cargando} role="status">
      {texto}
    </p>
  )
}
