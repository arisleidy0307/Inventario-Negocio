import { describe, expect, it, vi } from 'vitest'
import { ErrorApi, guardarSesion, leerToken, MENSAJE_SIN_CONEXION, pedir, registrarAlTerminarSesion } from './cliente'

function responder(estado: number, cuerpo?: unknown) {
  const respuesta = new Response(cuerpo === undefined ? null : JSON.stringify(cuerpo), {
    status: estado,
    headers: cuerpo === undefined ? {} : { 'Content-Type': 'application/json' },
  })
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuesta))
}

async function errorDe(promesa: Promise<unknown>): Promise<ErrorApi> {
  try {
    await promesa
  } catch (e) {
    return e as ErrorApi
  }
  throw new Error('La petición debía fallar')
}

describe('cliente de la API', () => {
  it('un 401 con sesión limpia la sesión guardada y avisa que terminó', async () => {
    // Preparar
    guardarSesion({ token: 'credencial-vieja', venceUtc: '2099-01-01T00:00:00Z' })
    const alTerminar = vi.fn()
    registrarAlTerminarSesion(alTerminar)
    responder(401, { title: 'Se requiere una sesión válida.', status: 401 })

    // Actuar
    const error = await errorDe(pedir('/api/auth/yo'))

    // Verificar
    expect(error.estado).toBe(401)
    expect(leerToken()).toBeNull()
    expect(alTerminar).toHaveBeenCalledOnce()
    registrarAlTerminarSesion(null)
  })

  it('un 401 sin sesión (credenciales malas al iniciar sesión) no se toma como sesión vencida', async () => {
    // Preparar
    const alTerminar = vi.fn()
    registrarAlTerminarSesion(alTerminar)
    responder(401, { title: 'Credenciales inválidas.', status: 401 })

    // Actuar
    const error = await errorDe(pedir('/api/auth/login', { metodo: 'POST', cuerpo: {} }))

    // Verificar
    expect(error.message).toBe('Credenciales inválidas.')
    expect(alTerminar).not.toHaveBeenCalled()
    registrarAlTerminarSesion(null)
  })

  it('un 400 de validación se convierte en errores por campo y no muestra el título en inglés', async () => {
    // Preparar
    responder(400, {
      title: 'One or more validation errors occurred.',
      status: 400,
      errors: {
        PrecioCosto: ['El precio de costo es obligatorio.'],
        '$.codigo': ['El valor no tiene el tipo esperado para este campo.'],
      },
    })

    // Actuar
    const error = await errorDe(pedir('/api/productos', { metodo: 'POST', cuerpo: {} }))

    // Verificar
    expect(error.errores).toEqual({
      precioCosto: ['El precio de costo es obligatorio.'],
      codigo: ['El valor no tiene el tipo esperado para este campo.'],
    })
    expect(error.message).not.toContain('One or more')
  })

  it('un error sin cuerpo da un mensaje genérico en español', async () => {
    // Preparar
    responder(404)

    // Actuar
    const error = await errorDe(pedir('/api/no-existe'))

    // Verificar
    expect(error.estado).toBe(404)
    expect(error.message).toBe('No se encontró lo que buscas.')
  })

  it('si la API no responde, el mensaje dice que no hubo conexión', async () => {
    // Preparar
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    // Actuar
    const error = await errorDe(pedir('/api/productos'))

    // Verificar
    expect(error.estado).toBe(0)
    expect(error.message).toBe(MENSAJE_SIN_CONEXION)
  })
})
