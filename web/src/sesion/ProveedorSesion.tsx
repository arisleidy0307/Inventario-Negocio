import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as auth from '../api/auth'
import { borrarSesion, guardarSesion, leerToken, MENSAJE_SESION_TERMINADA, registrarAlTerminarSesion } from '../api/cliente'
import type { UsuarioActual } from '../api/tipos'
import { ContextoSesion, type ValorSesion } from './contexto'

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioActual | null>(null)
  const [comprobando, setComprobando] = useState(true)
  const [aviso, setAviso] = useState<string | null>(null)

  const terminarSesion = useCallback((mensaje: string) => {
    borrarSesion()
    setUsuario(null)
    setAviso(mensaje)
  }, [])

  // Cualquier 401 con credencial, en cualquier pantalla, devuelve al inicio de sesión con un aviso.
  useEffect(() => {
    registrarAlTerminarSesion(() => terminarSesion(MENSAJE_SESION_TERMINADA))
    return () => registrarAlTerminarSesion(null)
  }, [terminarSesion])

  // Al abrir la aplicación, una sesión guardada solo vale si la API la reconoce.
  useEffect(() => {
    if (!leerToken()) {
      setComprobando(false)
      return
    }
    auth
      .obtenerUsuarioActual()
      .then(setUsuario)
      .catch(() => setUsuario(null))
      .finally(() => setComprobando(false))
  }, [])

  const iniciarSesion = useCallback(async (correo: string, contrasena: string) => {
    // Una credencial vieja no debe viajar con el inicio de sesión: su 401 se confundiría con una sesión vencida.
    borrarSesion()
    const respuesta = await auth.iniciarSesion(correo, contrasena)
    guardarSesion({ token: respuesta.token, venceUtc: respuesta.venceUtc })
    setAviso(null)
    // El login ya trae el usuario, pero /yo es la fuente de verdad (incluye los permisos otorgados).
    setUsuario(await auth.obtenerUsuarioActual())
  }, [])

  const cerrarSesion = useCallback(async () => {
    try {
      await auth.cerrarSesion()
    } catch {
      // Si la API no responde, la sesión se olvida igual en este navegador.
    }
    borrarSesion()
    setUsuario(null)
    setAviso('Cerraste sesión.')
  }, [])

  const recargarUsuario = useCallback(async () => {
    setUsuario(await auth.obtenerUsuarioActual())
  }, [])

  const limpiarAviso = useCallback(() => setAviso(null), [])

  const valor = useMemo<ValorSesion>(
    () => ({ usuario, comprobando, aviso, iniciarSesion, cerrarSesion, terminarSesion, recargarUsuario, limpiarAviso }),
    [usuario, comprobando, aviso, iniciarSesion, cerrarSesion, terminarSesion, recargarUsuario, limpiarAviso],
  )

  return <ContextoSesion.Provider value={valor}>{children}</ContextoSesion.Provider>
}
