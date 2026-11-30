import { useCallback, useEffect, useRef, useState } from 'react'
import { mensajeDeError } from '../api/cliente'

interface EstadoDatos<T> {
  datos: T | undefined
  cargando: boolean
  error: string | null
}

/**
 * Carga datos de la API al mostrar la página y cada vez que cambia `clave` (por ejemplo, el id de la ruta o un
 * filtro). `recargar` vuelve a pedirlos después de una acción; `setDatos` reemplaza lo cargado con lo que devolvió
 * la acción, sin otra petición.
 */
export function useDatos<T>(cargar: () => Promise<T>, clave: string | number = '') {
  const [estado, setEstado] = useState<EstadoDatos<T>>({ datos: undefined, cargando: true, error: null })
  const [version, setVersion] = useState(0)

  // La función cambia en cada render; lo que decide cuándo recargar es la clave.
  const funcion = useRef(cargar)
  useEffect(() => {
    funcion.current = cargar
  }, [cargar])

  useEffect(() => {
    let vigente = true
    setEstado((anterior) => ({ ...anterior, cargando: true, error: null }))
    funcion
      .current()
      .then((datos) => vigente && setEstado({ datos, cargando: false, error: null }))
      .catch((e) => vigente && setEstado((anterior) => ({ ...anterior, cargando: false, error: mensajeDeError(e) })))
    return () => {
      vigente = false
    }
  }, [clave, version])

  const recargar = useCallback(() => setVersion((v) => v + 1), [])
  const setDatos = useCallback((datos: T) => setEstado({ datos, cargando: false, error: null }), [])

  return { ...estado, recargar, setDatos }
}
