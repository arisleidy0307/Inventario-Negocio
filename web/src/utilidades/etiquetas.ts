// Nombres legibles de los valores que manda la API. Si un valor nuevo no está aquí, se muestra tal cual.

const ROLES: Record<string, string> = {
  Administrador: 'Administrador',
  Estandar: 'Estándar',
}

const OPERACIONES_OTORGABLES: Record<string, string> = {
  'Usuarios.Listar': 'Listar usuarios',
  'Ordenes.Recibir': 'Recibir órdenes de compra',
}

const TIPOS_NOTIFICACION: Record<string, string> = {
  SolicitudCreada: 'Solicitud creada',
  SolicitudAprobada: 'Solicitud aprobada',
  SolicitudRechazada: 'Solicitud rechazada',
  OrdenEmitida: 'Orden emitida',
  OrdenRecibida: 'Orden recibida',
}

const ACCIONES_AUDITORIA: Record<string, string> = {
  'SolicitudPermiso.Aprobar': 'Aprobó una solicitud',
  'SolicitudPermiso.Rechazar': 'Rechazó una solicitud',
  'Documento.Subir': 'Subió un documento',
  'Documento.Eliminar': 'Eliminó un documento',
  'Usuario.CambiarRol': 'Cambió el rol',
  'Usuario.Desactivar': 'Desactivó la cuenta',
  'Usuario.Reactivar': 'Reactivó la cuenta',
  'Usuario.RestablecerContrasena': 'Restableció su contraseña',
  'Usuario.ForzarRestablecimiento': 'Forzó el restablecimiento',
  'Usuario.CambiarContrasena': 'Cambió su contraseña',
}

const ENTIDADES_AUDITADAS: Record<string, string> = {
  SolicitudPermiso: 'Solicitud de permiso',
  Documento: 'Documento',
  Usuario: 'Usuario',
}

const TIPOS_MOVIMIENTO: Record<string, string> = {
  Entrada: 'Entrada',
  Salida: 'Salida',
}

export const nombreRol = (rol: string) => ROLES[rol] ?? rol
export const nombreOperacion = (operacion: string) => OPERACIONES_OTORGABLES[operacion] ?? operacion
export const nombreTipoNotificacion = (tipo: string) => TIPOS_NOTIFICACION[tipo] ?? tipo
export const nombreAccion = (accion: string) => ACCIONES_AUDITORIA[accion] ?? accion
export const nombreEntidad = (entidad: string) => ENTIDADES_AUDITADAS[entidad] ?? entidad
export const nombreMovimiento = (tipo: string) => TIPOS_MOVIMIENTO[tipo] ?? tipo

export const ENTIDADES_AUDITORIA = Object.keys(ENTIDADES_AUDITADAS)

/** Ayuda junto al campo de contraseña nueva. La regla la valida la API (PoliticaContrasena). */
export const AYUDA_CONTRASENA = 'Al menos 8 caracteres, con letras y números.'
