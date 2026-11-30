import { useCallback, useState } from 'react'
import { ErrorApi, mensajeDeError } from '../api/cliente'

/**
 * Estado de un formulario que envía algo a la API: desactiva el botón mientras se envía y guarda el error
 * para mostrarlo junto a cada campo o arriba del formulario.
 */
export function useEnvio() {
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<ErrorApi | null>(null)

  const enviar = useCallback(async <T>(accion: () => Promise<T>): Promise<T | undefined> => {
    setEnviando(true)
    setError(null)
    try {
      return await accion()
    } catch (e) {
      setError(e instanceof ErrorApi ? e : new ErrorApi(500, mensajeDeError(e)))
      return undefined
    } finally {
      setEnviando(false)
    }
  }, [])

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

  return { enviando, error, enviar, errorDe, mensajeGeneral, limpiarError, setError }
}
