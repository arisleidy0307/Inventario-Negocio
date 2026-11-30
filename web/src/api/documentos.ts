import { pedir, pedirArchivo } from './cliente'
import type { Documento, Mensaje } from './tipos'

export const listarDocumentos = () => pedir<Documento[]>('/api/documentos')

/** El campo multipart se llama «archivo», como lo espera la API. */
export function subirDocumento(archivo: File) {
  const formulario = new FormData()
  formulario.append('archivo', archivo)
  return pedir<Documento>('/api/documentos', { metodo: 'POST', formulario })
}

export const eliminarDocumento = (id: number) => pedir<Mensaje>(`/api/documentos/${id}`, { metodo: 'DELETE' })

/**
 * Un enlace simple no lleva la credencial, así que el archivo se pide con fetch y se guarda desde un enlace
 * temporal.
 */
export async function descargarDocumento(documento: Documento) {
  const contenido = await pedirArchivo(`/api/documentos/${documento.id}/descargar`)
  const direccion = URL.createObjectURL(contenido)
  const enlace = document.createElement('a')
  enlace.href = direccion
  enlace.download = documento.nombre
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  URL.revokeObjectURL(direccion)
}
