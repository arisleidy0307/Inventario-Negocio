// Cliente de la API: agrega la credencial, convierte cada error en un mensaje en español y avisa cuando la
// sesión deja de valer. Ninguna pantalla muestra un error crudo, una traza ni un JSON (RD-08).

const CLAVE_SESION = 'stockcore.sesion'

export const MENSAJE_SIN_CONEXION = 'No se pudo conectar con el servidor. Revisa que la API esté levantada e intenta de nuevo.'
export const MENSAJE_SESION_TERMINADA = 'Tu sesión terminó. Inicia sesión de nuevo.'

const MENSAJES_POR_ESTADO: Record<number, string> = {
  400: 'Revisa los datos e intenta de nuevo.',
  401: MENSAJE_SESION_TERMINADA,
  403: 'No tienes permiso para realizar esta operación.',
  404: 'No se encontró lo que buscas.',
  409: 'La operación no se pudo completar porque el dato cambió. Actualiza e intenta de nuevo.',
  413: 'El archivo es demasiado grande.',
  500: 'Ocurrió un error inesperado. Intenta de nuevo más tarde.',
}

/** Error de una petición, listo para mostrar. `errores` trae los mensajes de validación por campo. */
export class ErrorApi extends Error {
  readonly estado: number
  readonly errores: Record<string, string[]>

  constructor(estado: number, mensaje: string, errores: Record<string, string[]> = {}) {
    super(mensaje)
    this.name = 'ErrorApi'
    this.estado = estado
    this.errores = errores
  }

  get tieneErroresDeCampo(): boolean {
    return Object.keys(this.errores).length > 0
  }
}

/** Mensaje para mostrar a partir de cualquier error capturado. */
export function mensajeDeError(error: unknown): string {
  if (error instanceof ErrorApi) return error.message
  return MENSAJES_POR_ESTADO[500]
}

// ---- Sesión guardada en el navegador ----

interface SesionGuardada {
  token: string
  venceUtc: string
}

export function guardarSesion(sesion: SesionGuardada): void {
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion))
}

export function borrarSesion(): void {
  localStorage.removeItem(CLAVE_SESION)
}

/** La credencial guardada, o `null` si no hay o ya venció. */
export function leerToken(): string | null {
  const texto = localStorage.getItem(CLAVE_SESION)
  if (!texto) return null
  try {
    const sesion = JSON.parse(texto) as SesionGuardada
    if (!sesion.token || new Date(sesion.venceUtc).getTime() <= Date.now()) {
      borrarSesion()
      return null
    }
    return sesion.token
  } catch {
    borrarSesion()
    return null
  }
}

let alTerminarSesion: (() => void) | null = null

/** El contexto de sesión se registra aquí para enterarse de un 401. */
export function registrarAlTerminarSesion(funcion: (() => void) | null): void {
  alTerminarSesion = funcion
}

// ---- Peticiones ----

interface OpcionesPeticion {
  metodo?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  cuerpo?: unknown
  formulario?: FormData
}

async function enviar(ruta: string, opciones: OpcionesPeticion): Promise<Response> {
  const cabeceras: Record<string, string> = { Accept: 'application/json' }
  const token = leerToken()
  if (token) cabeceras.Authorization = `Bearer ${token}`

  let cuerpo: BodyInit | undefined
  if (opciones.formulario) {
    cuerpo = opciones.formulario
  } else if (opciones.cuerpo !== undefined) {
    cabeceras['Content-Type'] = 'application/json'
    cuerpo = JSON.stringify(opciones.cuerpo)
  }

  let respuesta: Response
  try {
    respuesta = await fetch(ruta, { method: opciones.metodo ?? 'GET', headers: cabeceras, body: cuerpo })
  } catch {
    throw new ErrorApi(0, MENSAJE_SIN_CONEXION)
  }

  if (!respuesta.ok) {
    const error = await convertirEnError(respuesta)
    // Un 401 con credencial significa que la sesión ya no vale (venció, se cerró o cambió la contraseña).
    // Sin credencial (por ejemplo, el inicio de sesión) es solo la respuesta de esa operación.
    if (respuesta.status === 401 && token) {
      borrarSesion()
      alTerminarSesion?.()
    }
    throw error
  }
  return respuesta
}

/** Petición que responde JSON (o nada). */
export async function pedir<T>(ruta: string, opciones: OpcionesPeticion = {}): Promise<T> {
  const respuesta = await enviar(ruta, opciones)
  const texto = await respuesta.text()
  return (texto ? JSON.parse(texto) : undefined) as T
}

/** Petición que responde un archivo. */
export async function pedirArchivo(ruta: string): Promise<Blob> {
  const respuesta = await enviar(ruta, {})
  return respuesta.blob()
}

// ---- Errores ----

interface ProblemaApi {
  title?: unknown
  errors?: unknown
}

async function convertirEnError(respuesta: Response): Promise<ErrorApi> {
  const estado = respuesta.status
  let problema: ProblemaApi | null = null
  try {
    problema = (await respuesta.json()) as ProblemaApi
  } catch {
    // Sin cuerpo JSON: un 404 de ruta, o el proxy sin la API detrás.
  }

  if (!problema) {
    if (estado >= 500) return new ErrorApi(estado, MENSAJE_SIN_CONEXION)
    return new ErrorApi(estado, MENSAJES_POR_ESTADO[estado] ?? MENSAJES_POR_ESTADO[500])
  }

  // Validación automática de ASP.NET: el título viene en inglés, así que se usan los mensajes de cada campo.
  if (problema.errors && typeof problema.errors === 'object') {
    const errores = erroresPorCampo(problema.errors as Record<string, unknown>)
    const mensajes = Object.values(errores).flat()
    const mensaje = mensajes.length === 1 ? mensajes[0] : MENSAJES_POR_ESTADO[400]
    return new ErrorApi(estado, mensaje, errores)
  }

  const titulo = typeof problema.title === 'string' && problema.title.trim() ? problema.title : null
  return new ErrorApi(estado, titulo ?? MENSAJES_POR_ESTADO[estado] ?? MENSAJES_POR_ESTADO[500])
}

/** Las claves llegan como `PrecioCosto` o `$.precioCosto`; aquí quedan como `precioCosto`. */
export function normalizarCampo(clave: string): string {
  const ultima = clave.replace(/^\$\.?/, '').split('.').pop() ?? ''
  return ultima.charAt(0).toLowerCase() + ultima.slice(1)
}

function erroresPorCampo(errores: Record<string, unknown>): Record<string, string[]> {
  const resultado: Record<string, string[]> = {}
  for (const [clave, valor] of Object.entries(errores)) {
    if (!Array.isArray(valor)) continue
    const mensajes = valor.filter((m): m is string => typeof m === 'string')
    if (mensajes.length === 0) continue
    const campo = normalizarCampo(clave) || 'general'
    resultado[campo] = [...(resultado[campo] ?? []), ...mensajes]
  }
  return resultado
}
