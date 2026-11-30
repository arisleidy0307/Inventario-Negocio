// Lo que devuelve la API (JSON en camelCase). Las fechas llegan en ISO 8601 UTC y los montos en DOP.

export type Rol = 'Administrador' | 'Estandar'

export interface UsuarioActual {
  id: number
  nombre: string
  correo: string
  rol: Rol
  permisos?: string[] | null
}

export interface RespuestaLogin {
  token: string
  tipo: 'Bearer'
  venceUtc: string
  usuario: UsuarioActual
}

export interface Mensaje {
  mensaje: string
}

export type EstadoUsuario = 'Activo' | 'Pendiente de activación' | 'Bloqueado temporalmente' | 'Desactivado'

export interface UsuarioResumen {
  id: number
  nombre: string
  correo: string
  rol: Rol
  estado: EstadoUsuario
  activo: boolean
  deshabilitado: boolean
  fechaCreacion: string
}

export type EstadoSolicitud = 'Pendiente' | 'Aprobada' | 'Aplicada' | 'Rechazada'

export interface SolicitudPermiso {
  id: number
  solicitanteId: number
  solicitanteCorreo: string | null
  operacion: string
  justificacion: string | null
  estado: EstadoSolicitud
  fechaSolicitud: string
  aprobadaPorId: number | null
  fechaAprobacion: string | null
  rechazadaPorId: number | null
  fechaRechazo: string | null
  motivoRechazo: string | null
  fechaAplicacion: string | null
}

export interface Producto {
  id: number
  codigo: string
  nombre: string
  precioCosto: number
  stock: number
  activo: boolean
}

export interface Proveedor {
  id: number
  nombre: string
  correo: string | null
  telefono: string | null
}

export interface Movimiento {
  id: number
  productoId: number
  tipo: 'Entrada' | 'Salida'
  cantidad: number
  fecha: string
  ordenCompraId: number | null
}

export type EstadoOrden = 'Borrador' | 'Emitida' | 'Recibida' | 'Cancelada'

export interface DetalleOrden {
  productoId: number
  producto: string | null
  cantidad: number
  costoUnitario: number
}

export interface OrdenCompra {
  id: number
  proveedorId: number
  proveedor: string | null
  estado: EstadoOrden
  creadaPorUsuarioId: number
  fechaCreacion: string
  fechaEmision: string | null
  fechaRecepcion: string | null
  recibidaPorUsuarioId: number | null
  fechaCancelacion: string | null
  motivoCancelacion: string | null
  total: number
  detalles: DetalleOrden[]
}

export interface Cotizacion {
  ordenId: number
  estado: EstadoOrden
  monedaOrden: 'DOP'
  totalOrden: number
  moneda: string
  tasa: number
  totalConvertido: number
  fechaTasa: string | null
  fuente: string
}

export interface Documento {
  id: number
  nombre: string
  tipo: string
  tamanoBytes: number
  fechaSubida: string
  subidoPorUsuarioId: number
}

export type TipoNotificacion =
  | 'SolicitudCreada'
  | 'SolicitudAprobada'
  | 'SolicitudRechazada'
  | 'OrdenEmitida'
  | 'OrdenRecibida'

export interface Notificacion {
  id: number
  tipo: TipoNotificacion
  titulo: string
  mensaje: string
  fecha: string
  leida: boolean
  fechaLectura: string | null
}

export interface Bandeja {
  noLeidas: number
  notificaciones: Notificacion[]
}

export interface Preferencias {
  correo: boolean
  bandeja: boolean
}

export type EstadoCorreo = 'Pendiente' | 'Enviado' | 'Fallido'

export interface CorreoEnCola {
  id: number
  destinatario: string
  asunto: string
  estado: EstadoCorreo
  intentos: number
  fechaCreacion: string
  fechaUltimoIntento: string | null
  fechaEnvio: string | null
  ultimoError: string | null
}

export interface ReporteSolicitudes {
  desde: string | null
  hasta: string | null
  alcance: string
  total: number
  porEstado: { estado: EstadoSolicitud; cantidad: number }[]
  filas: { mes: string; estado: EstadoSolicitud; cantidad: number }[]
}

export interface FilaCompras {
  proveedorId: number
  proveedor: string
  ordenesRecibidas: number
  unidades: number
  montoTotal: number
  montoPromedioPorOrden: number
}

export interface ReporteCompras {
  pregunta: string
  desde: string | null
  hasta: string | null
  alcance: string
  moneda: 'DOP'
  totalOrdenes: number
  totalUnidades: number
  montoTotal: number
  filas: FilaCompras[]
}

export type EntidadAuditada = 'SolicitudPermiso' | 'Documento' | 'Usuario'

export interface RegistroAuditoria {
  id: number
  usuarioId: number
  usuario: string
  accion: string
  entidad: EntidadAuditada
  entidadId: number
  fecha: string
  valorAnterior: Record<string, unknown>
  valorNuevo: Record<string, unknown>
}

export interface ConsultaAuditoria {
  desde: string | null
  hasta: string | null
  total: number
  mostrados: number
  registros: RegistroAuditoria[]
}
