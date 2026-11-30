import { useCallback, useState } from 'react'
import { ErrorApi, mensajeDeError } from '../api/cliente'

export type Resultado<T> = { ok: true; valor: T } | { ok: false; error: ErrorApi }

/**
 * Estado de un formulario que envía algo a la API: desactiva el botón mientras se envía y guarda el error
 * para mostrarlo junto a cada campo o arriba del formulario.
 */
export function useEnvio() {
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<ErrorApi | null>(null)

  /** Ejecuta la acción y devuelve el valor o el error, para decidir qué hacer con cada código. */
  const intentar = useCallback(async <T>(accion: () => Promise<T>): Promise<Resultado<T>> => {
    setEnviando(true)
    setError(null)
    try {
      return { ok: true, valor: await accion() }
    } catch (e) {
      const fallo = e instanceof ErrorApi ? e : new ErrorApi(500, mensajeDeError(e))
      setError(fallo)
      return { ok: false, error: fallo }
    } finally {
      setEnviando(false)
    }
  }, [])

  /** Igual que `intentar`, pero solo devuelve el valor (o `undefined` si falló). */
  const enviar = useCallback(
    async <T>(accion: () => Promise<T>): Promise<T | undefined> => {
      const resultado = await intentar(accion)
      return resultado.ok ? resultado.valor : undefined
    },
    [intentar],
  )

  const errorDe = (campo: string) => error?.errores[campo]

  /** Lo que no se puede mostrar junto a un campo del formulario se muestra arriba. */
  const mensajeGeneral = (campos: string[]): string | null => {
    if (!error) return null
    if (!error.tieneErroresDeCampo) return error.message
    const sueltos = Object.entries(error.errores)
      .filter(([campo]) => !campos.includes(campo))
      .flatMap(([, mensajes]) => mensajes)
    return sueltos.length > 0 ? sueltos.join(' ') : null
  }

  const limpiarError = useCallback(() => setError(null), [])

  return { enviando, error, intentar, enviar, errorDe, mensajeGeneral, limpiarError }
}

/** 409 o 404 al actuar sobre un dato: otra persona lo cambió antes. Se avisa y se recarga la vista. */
export const cambioAjeno = (error: ErrorApi) => error.estado === 409 || error.estado === 404
