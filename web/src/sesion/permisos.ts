import type { UsuarioActual } from '../api/tipos'

// Espejo de src/Core/Seguridad/PoliticasAcceso.cs, SOLO para mostrar u ocultar opciones en la interfaz.
// Quien decide es la API (RD-06): si una operación se invoca igual, el servidor la rechaza con 403.
// Si cambia la exigencia de una operación en el backend, se cambia aquí también.

type Exigencia = 'sesion' | 'administrador' | 'otorgable'

const EXIGENCIAS = {
  'Auth.Yo': 'sesion',
  'Auth.Logout': 'sesion',
  'Auth.CambiarPassword': 'sesion',

  'Usuarios.Listar': 'otorgable',
  'Usuarios.CambiarRol': 'administrador',
  'Usuarios.Desactivar': 'administrador',
  'Usuarios.Reactivar': 'administrador',
  'Usuarios.ForzarRestablecimiento': 'administrador',

  'Permisos.Catalogo': 'sesion',
  'Permisos.Solicitar': 'sesion',
  'Permisos.MisSolicitudes': 'sesion',
  'Permisos.VerSolicitud': 'sesion',
  'Permisos.ListarPendientes': 'administrador',
  'Permisos.Aprobar': 'administrador',
  'Permisos.Rechazar': 'administrador',

  'Documentos.Subir': 'sesion',
  'Documentos.Listar': 'sesion',
  'Documentos.Ver': 'sesion',
  'Documentos.Descargar': 'sesion',
  'Documentos.Eliminar': 'sesion',

  'Notificaciones.Listar': 'sesion',
  'Notificaciones.MarcarLeida': 'sesion',
  'Notificaciones.Preferencias': 'sesion',

  'Correos.Listar': 'administrador',
  'Auditoria.Consultar': 'administrador',

  'Reportes.SolicitudesPermiso': 'sesion',
  'Reportes.ComprasPorProveedor': 'sesion',

  'Productos.Crear': 'administrador',
  'Productos.Listar': 'sesion',
  'Productos.Movimientos': 'sesion',
  'Proveedores.Crear': 'administrador',
  'Proveedores.Listar': 'sesion',
  'Ordenes.Crear': 'sesion',
  'Ordenes.AgregarDetalle': 'sesion',
  'Ordenes.Listar': 'sesion',
  'Ordenes.Ver': 'sesion',
  'Ordenes.Emitir': 'administrador',
  'Ordenes.Recibir': 'otorgable',
  'Ordenes.Cancelar': 'administrador',
  'Ordenes.Cotizar': 'sesion',
} as const satisfies Record<string, Exigencia>

export type Operacion = keyof typeof EXIGENCIAS

/** ¿Debe la interfaz ofrecerle esta operación al usuario? */
export function puede(usuario: UsuarioActual | null | undefined, operacion: Operacion): boolean {
  if (!usuario) return false
  if (usuario.rol === 'Administrador') return true

  const exigencia: Exigencia = EXIGENCIAS[operacion]
  if (exigencia === 'sesion') return true
  if (exigencia === 'otorgable') return usuario.permisos?.includes(operacion) ?? false
  return false
}

export const esAdministrador = (usuario: UsuarioActual | null | undefined) => usuario?.rol === 'Administrador'
