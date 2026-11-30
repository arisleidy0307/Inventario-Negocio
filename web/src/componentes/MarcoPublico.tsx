import type { ReactNode } from 'react'
import estilos from './MarcoPublico.module.css'

interface Props {
  titulo: string
  /** Una línea bajo el título que dice qué hacer en la página. */
  subtitulo?: string
  /** Enlace arriba a la derecha, como «¿No tienes cuenta? Crear cuenta». */
  esquina?: ReactNode
  children: ReactNode
  pie?: ReactNode
}

// El mismo ciclo que sigue cada orden de compra dentro del sistema, dicho en palabras del almacén.
const CICLO = [
  { estado: 'Borrador', detalle: 'Se arma con sus productos' },
  { estado: 'Emitida', detalle: 'Se envía al proveedor' },
  { estado: 'Recibida', detalle: 'La mercancía entra al stock' },
]

const AREAS = [
  { nombre: 'Inventario', detalle: 'Productos, proveedores, órdenes de compra y reportes.' },
  { nombre: 'Mi cuenta', detalle: 'Notificaciones, documentos y solicitudes de permiso.' },
  { nombre: 'Administración', detalle: 'Usuarios, cola de correos e historial de auditoría.' },
]

/**
 * Páginas sin sesión (inicio de sesión, registro, recuperación). En la PC ocupan la pantalla en dos columnas: a la
 * izquierda qué es el sistema y a la derecha el formulario. En el teléfono queda solo el formulario con la marca arriba.
 */
export function MarcoPublico({ titulo, subtitulo, esquina, children, pie }: Props) {
  return (
    <div className={estilos.pantalla}>
      <aside className={estilos.presentacion}>
        <p className={estilos.marca}>Stock Core</p>

        <div className={estilos.contenidoPresentacion}>
          <div className={estilos.bloqueLema}>
            <h2 className={estilos.lema}>El inventario y las compras del negocio, al día.</h2>
            <p className={estilos.descripcion}>
              Registra productos y proveedores, sigue cada orden de compra hasta que la mercancía llega al almacén y
              consulta el stock con sus movimientos.
            </p>
          </div>

          <ol className={estilos.ciclo} aria-label="Ciclo de una orden de compra">
            {CICLO.map((paso) => (
              <li key={paso.estado}>
                <span className={estilos.punto} aria-hidden="true" />
                <span className={estilos.estado}>{paso.estado}</span>
                <span className={estilos.detalleEstado}>{paso.detalle}</span>
              </li>
            ))}
          </ol>

          <dl className={estilos.areas}>
            {AREAS.map((area) => (
              <div key={area.nombre}>
                <dt>{area.nombre}</dt>
                <dd>{area.detalle}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className={estilos.creditos}>Programación III · ITLA · 2026</p>
      </aside>

      <main className={estilos.zonaFormulario}>
        {esquina && <div className={estilos.esquina}>{esquina}</div>}
        <div className={estilos.columnaFormulario}>
          <p className={estilos.marcaMovil}>Stock Core</p>
          <header className={estilos.encabezado}>
            <h1 className={estilos.titulo}>{titulo}</h1>
            {subtitulo && <p className={estilos.subtitulo}>{subtitulo}</p>}
          </header>
          {children}
          {pie && <nav className={estilos.pie}>{pie}</nav>}
        </div>
      </main>
    </div>
  )
}
