import { useRef, useState, type FormEvent } from 'react'
import { subirDocumento } from '../../api/documentos'
import type { Documento } from '../../api/tipos'
import { Aviso } from '../../componentes/Aviso'
import { Boton } from '../../componentes/Boton'
import { Campo } from '../../componentes/Campo'
import { formatearTamano } from '../../utilidades/formato'
import { useEnvio } from '../../utilidades/useEnvio'
import estilos from './Documentos.module.css'

export function SubirDocumento({ onSubido }: { onSubido: (documento: Documento) => void }) {
  const { enviando, enviar, error } = useEnvio()
  const [archivo, setArchivo] = useState<File | null>(null)
  const entrada = useRef<HTMLInputElement>(null)

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault()
    if (!archivo) return
    // El tamaño máximo lo decide la API (DOCUMENTOS_MAX_MB); si se pasa, se muestra su mensaje.
    const subido = await enviar(() => subirDocumento(archivo))
    if (subido) {
      setArchivo(null)
      if (entrada.current) entrada.current.value = ''
      onSubido(subido)
    }
  }

  return (
    <form className={estilos.subir} onSubmit={alEnviar} noValidate>
      <Campo
        id="archivo"
        etiqueta="Archivo"
        ayuda={archivo ? `${archivo.name} · ${formatearTamano(archivo.size)}` : 'Hasta 10 MB.'}
      >
        <input
          ref={entrada}
          id="archivo"
          type="file"
          className={estilos.selectorArchivo}
          onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
          aria-describedby="archivo-ayuda"
        />
      </Campo>
      <Boton type="submit" variante="principal" enviando={enviando} disabled={!archivo}>
        Subir documento
      </Boton>
      {error && (
        <div className={estilos.errorSubida}>
          <Aviso tipo="error">{error.message}</Aviso>
        </div>
      )}
    </form>
  )
}
