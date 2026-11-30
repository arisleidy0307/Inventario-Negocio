import { useEffect, useState } from 'react'
import { listarUsuarios } from '../api/usuarios'
import { useUsuario } from '../sesion/contexto'
import { puede } from '../sesion/permisos'

/**
 * Las órdenes y los documentos solo traen el id de quien los creó. Si el usuario puede listar usuarios, se muestra
 * el correo; si no, «Tú» para lo propio y el número para lo demás.
 */
export function useNombresUsuarios(): (id: number) => string {
  const yo = useUsuario()
  const puedeListar = puede(yo, 'Usuarios.Listar')
  const [correos, setCorreos] = useState<Map<number, string>>(new Map())

  useEffect(() => {
    if (!puedeListar) return
    listarUsuarios()
      .then((usuarios) => setCorreos(new Map(usuarios.map((u) => [u.id, u.correo]))))
      .catch(() => undefined) // Sin la lista se muestran los números; no es motivo para un error en pantalla.
  }, [puedeListar])

  return (id: number) => (id === yo.id ? 'Tú' : (correos.get(id) ?? `Usuario ${id}`))
}
