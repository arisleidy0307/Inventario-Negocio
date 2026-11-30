import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { BarraSuperior } from './BarraSuperior'
import { MenuLateral } from './MenuLateral'
import estilos from './MarcoAplicacion.module.css'

export function MarcoAplicacion() {
  const [menuAbierto, setMenuAbierto] = useState(false)

  return (
    <div className={estilos.marco}>
      <MenuLateral abierto={menuAbierto} onNavegar={() => setMenuAbierto(false)} />
      {menuAbierto && <div className={estilos.velo} onClick={() => setMenuAbierto(false)} aria-hidden="true" />}
      <div className={estilos.principal}>
        <BarraSuperior onAlternarMenu={() => setMenuAbierto((abierto) => !abierto)} />
        <main className={estilos.contenido}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
