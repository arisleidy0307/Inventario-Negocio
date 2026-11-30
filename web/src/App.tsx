import { Route, Routes } from 'react-router-dom'
import { MarcoAplicacion } from './componentes/MarcoAplicacion'
import { InicioSesion } from './paginas/acceso/InicioSesion'
import { RecuperarContrasena } from './paginas/acceso/RecuperarContrasena'
import { ReenviarActivacion } from './paginas/acceso/ReenviarActivacion'
import { Registro } from './paginas/acceso/Registro'
import { RestablecerContrasena } from './paginas/acceso/RestablecerContrasena'
import { PaginaAuditoria } from './paginas/auditoria/PaginaAuditoria'
import { PaginaCorreos } from './paginas/correos/PaginaCorreos'
import { PaginaDocumentos } from './paginas/documentos/PaginaDocumentos'
import { Panel } from './paginas/inicio/Panel'
import { DetalleOrden } from './paginas/ordenes/DetalleOrden'
import { PaginaOrdenes } from './paginas/ordenes/PaginaOrdenes'
import { NoEncontrada } from './paginas/NoEncontrada'
import { PaginaNotificaciones } from './paginas/notificaciones/PaginaNotificaciones'
import { Perfil } from './paginas/perfil/Perfil'
import { PaginaProductos } from './paginas/productos/PaginaProductos'
import { PaginaProveedores } from './paginas/proveedores/PaginaProveedores'
import { PaginaReportes } from './paginas/reportes/PaginaReportes'
import { MisSolicitudes } from './paginas/solicitudes/MisSolicitudes'
import { SolicitudesPendientes } from './paginas/solicitudes/SolicitudesPendientes'
import { PaginaUsuarios } from './paginas/usuarios/PaginaUsuarios'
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
        <Route path="productos" element={<PaginaProductos />} />
        <Route path="proveedores" element={<PaginaProveedores />} />
        <Route path="ordenes" element={<PaginaOrdenes />} />
        <Route path="ordenes/:id" element={<DetalleOrden />} />
        <Route path="reportes" element={<PaginaReportes />} />
        <Route path="notificaciones" element={<PaginaNotificaciones />} />
        <Route path="documentos" element={<PaginaDocumentos />} />
        <Route path="solicitudes" element={<MisSolicitudes />} />
        <Route path="perfil" element={<Perfil />} />
        <Route
          path="usuarios"
          element={
            <RutaProtegida operacion="Usuarios.Listar">
              <PaginaUsuarios />
            </RutaProtegida>
          }
        />
        <Route
          path="solicitudes/pendientes"
          element={
            <RutaProtegida operacion="Permisos.ListarPendientes">
              <SolicitudesPendientes />
            </RutaProtegida>
          }
        />
        <Route
          path="correos"
          element={
            <RutaProtegida operacion="Correos.Listar">
              <PaginaCorreos />
            </RutaProtegida>
          }
        />
        <Route
          path="auditoria"
          element={
            <RutaProtegida operacion="Auditoria.Consultar">
              <PaginaAuditoria />
            </RutaProtegida>
          }
        />
      </Route>

      <Route path="*" element={<NoEncontrada />} />
    </Routes>
  )
}
