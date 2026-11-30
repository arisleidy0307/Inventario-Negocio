import { Route, Routes } from 'react-router-dom'
import { MarcoAplicacion } from './componentes/MarcoAplicacion'
import { InicioSesion } from './paginas/acceso/InicioSesion'
import { RecuperarContrasena } from './paginas/acceso/RecuperarContrasena'
import { ReenviarActivacion } from './paginas/acceso/ReenviarActivacion'
import { Registro } from './paginas/acceso/Registro'
import { RestablecerContrasena } from './paginas/acceso/RestablecerContrasena'
import { Panel } from './paginas/inicio/Panel'
import { NoEncontrada } from './paginas/NoEncontrada'
import { Perfil } from './paginas/perfil/Perfil'
import { RutaProtegida } from './sesion/RutaProtegida'

export function App() {
  return (
    <Routes>
      {/* Páginas públicas, sin menú */}
      <Route path="/iniciar-sesion" element={<InicioSesion />} />
      <Route path="/registro" element={<Registro />} />
      <Route path="/recuperar-contrasena" element={<RecuperarContrasena />} />
      <Route path="/restablecer-contrasena" element={<RestablecerContrasena />} />
      <Route path="/reenviar-activacion" element={<ReenviarActivacion />} />

      {/* Todo lo demás exige sesión; cada ruta indica la operación que hace falta para verla */}
      <Route
        element={
          <RutaProtegida>
            <MarcoAplicacion />
          </RutaProtegida>
        }
      >
        <Route index element={<Panel />} />
        <Route path="perfil" element={<Perfil />} />
      </Route>

      <Route path="*" element={<NoEncontrada />} />
    </Routes>
  )
}
