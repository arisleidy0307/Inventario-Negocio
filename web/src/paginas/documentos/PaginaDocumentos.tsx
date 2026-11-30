import { useState } from 'react'
import { Download } from 'lucide-react'
import { mensajeDeError } from '../../api/cliente'
import { descargarDocumento, eliminarDocumento, listarDocumentos } from '../../api/documentos'
import type { Documento } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { Boton } from '../../componentes/Boton'
import { Cargando } from '../../componentes/Cargando'
import { Confirmacion } from '../../componentes/Confirmacion'
import { EstadoVacio } from '../../componentes/EstadoVacio'
import pagina from '../../componentes/Pagina.module.css'
import { Recuadro } from '../../componentes/Recuadro'
import { Tabla } from '../../componentes/Tabla'
import { useUsuario } from '../../sesion/contexto'
import { esAdministrador } from '../../sesion/permisos'
import { formatearFecha, formatearTamano } from '../../utilidades/formato'
import { useDatos } from '../../utilidades/useDatos'
import { cambioAjeno, useEnvio } from '../../utilidades/useEnvio'
import { useNombresUsuarios } from '../../utilidades/useNombresUsuarios'
import { SubirDocumento } from './SubirDocumento'

type Mensaje = { tipo: 'exito' | 'error'; texto: string }

export function PaginaDocumentos() {
  const usuario = useUsuario()
  const documentos = useDatos(listarDocumentos)
  const nombreUsuario = useNombresUsuarios()
  const eliminacion = useEnvio()
  const [aEliminar, setAEliminar] = useState<Documento | null>(null)
  const [descargando, setDescargando] = useState<number | null>(null)
  const [mensaje, setMensaje] = useState<Mensaje | null>(null)
  // El Estándar solo ve los suyos; el Administrador ve todos y le sirve saber de quién es cada uno.
  const verDueno = esAdministrador(usuario)

  async function descargar(documento: Documento) {
    setDescargando(documento.id)
    try {
      await descargarDocumento(documento)
    } catch (e) {
      setMensaje({ tipo: 'error', texto: mensajeDeError(e) })
    } finally {
      setDescargando(null)
    }
  }

  async function eliminar() {
    if (!aEliminar) return
    const resultado = await eliminacion.intentar(() => eliminarDocumento(aEliminar.id))
    if (resultado.ok || cambioAjeno(resultado.error)) {
      setMensaje(resultado.ok ? { tipo: 'exito', texto: resultado.valor.mensaje } : { tipo: 'error', texto: resultado.error.message })
      setAEliminar(null)
      documentos.recargar()
    }
  }

  return (
    <div className={pagina.pagina}>
      <Recuadro titulo="Subir un documento">
        <SubirDocumento
          onSubido={(documento) => {
            setMensaje({ tipo: 'exito', texto: `Se subió ${documento.nombre}.` })
            documentos.recargar()
          }}
        />
      </Recuadro>

      {mensaje && (
        <Aviso tipo={mensaje.tipo} onCerrar={() => setMensaje(null)} duracion={mensaje.tipo === 'exito' ? 4000 : undefined}>
          {mensaje.texto}
        </Aviso>
      )}
      {documentos.error && <Aviso tipo="error">{documentos.error}</Aviso>}
      {documentos.cargando && !documentos.datos && <Cargando texto="Cargando documentos…" />}
      {documentos.datos?.length === 0 && <EstadoVacio texto="Todavía no hay documentos. Sube el primero arriba." />}
      {documentos.datos && documentos.datos.length > 0 && (
        <Tabla>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Tipo</th>
              <th className="numero">Tamaño</th>
              <th>Subido</th>
              {verDueno && <th>Subido por</th>}
              <th>
                <span className="solo-lectores">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {documentos.datos.map((d) => (
              <tr key={d.id}>
                <td className={pagina.recortado} title={d.nombre}>
                  {d.nombre}
                </td>
                <td>{d.tipo}</td>
                <td className="numero">{formatearTamano(d.tamanoBytes)}</td>
                <td className="fecha">{formatearFecha(d.fechaSubida)}</td>
                {verDueno && <td>{nombreUsuario(d.subidoPorUsuarioId)}</td>}
                <td>
                  <div className={pagina.accionesFila}>
                    <Boton pequeno onClick={() => descargar(d)} enviando={descargando === d.id}>
                      <Download size={14} aria-hidden="true" />
                      Descargar
                    </Boton>
                    <Boton pequeno variante="peligro" onClick={() => setAEliminar(d)}>
                      Eliminar
                    </Boton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}

      {aEliminar && (
        <Confirmacion
          titulo="Eliminar documento"
          textoConfirmar="Eliminar"
          peligro
          onConfirmar={eliminar}
          onCancelar={() => setAEliminar(null)}
          enviando={eliminacion.enviando}
          error={eliminacion.error?.message}
        >
          <p>
            <strong>{aEliminar.nombre}</strong> dejará de aparecer en la lista. El registro se conserva en el historial.
          </p>
        </Confirmacion>
      )}
    </div>
  )
}
