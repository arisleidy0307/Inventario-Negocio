import { Route, Routes } from 'react-router-dom'
import { MarcoAplicacion } from './componentes/MarcoAplicacion'
import { InicioSesion } from './paginas/acceso/InicioSesion'
import { Panel } from './paginas/inicio/Panel'
import { NoEncontrada } from './paginas/NoEncontrada'
import { RutaProtegida } from './sesion/RutaProtegida'

export function App() {
  return (
    <Routes>
      {/* Páginas públicas, sin menú */}
      <Route path="/iniciar-sesion" element={<InicioSesion />} />

      {/* Todo lo demás exige sesión; cada ruta indica la operación que hace falta para verla */}
      <Route
        element={
          <RutaProtegida>
            <MarcoAplicacion />
          </RutaProtegida>
        }
      >
        <Route index element={<Panel />} />
      </Route>

      <Route path="*" element={<NoEncontrada />} />
    </Routes>
  )
}
