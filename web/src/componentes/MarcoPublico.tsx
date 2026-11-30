import type { ReactNode } from 'react'
import estilos from './MarcoPublico.module.css'

interface Props {
  titulo: string
  /** Una línea bajo el título que dice qué hacer en la página. */
  subtitulo?: string
  children: ReactNode
  pie?: ReactNode
}

const CICLO = ['Borrador', 'Emitida', 'Recibida']

/**
 * Páginas sin sesión (inicio de sesión, registro, recuperación). En la PC ocupan la pantalla en dos columnas: a la
 * izquierda qué es el sistema y a la derecha el formulario. En el teléfono queda solo el formulario con la marca arriba.
 */
export function MarcoPublico({ titulo, subtitulo, children, pie }: Props) {
  return (
    <div className={estilos.pantalla}>
      <aside className={estilos.presentacion}>
        <p className={estilos.marca}>Stock Core</p>

        <div className={estilos.contenidoPresentacion}>
          <h2 className={estilos.lema}>Inventario y órdenes de compra del negocio</h2>
          <p className={estilos.descripcion}>
            Registra productos y proveedores, lleva cada orden de compra hasta que la mercancía entra al almacén y
            consulta el stock con sus movimientos.
          </p>

          {/* El mismo ciclo que sigue cada orden dentro del sistema */}
          <ol className={estilos.ciclo} aria-label="Ciclo de una orden de compra">
            {CICLO.map((estado) => (
              <li key={estado}>
                <span className={estilos.punto} aria-hidden="true" />
                {estado}
              </li>
            ))}
          </ol>

          <dl className={estilos.modulos}>
            <div>
              <dt>Inventario</dt>
              <dd>Productos, proveedores, órdenes y reportes de compras.</dd>
            </div>
            <div>
              <dt>Cuenta</dt>
              <dd>Notificaciones, documentos y solicitudes de permiso.</dd>
            </div>
            <div>
              <dt>Administración</dt>
              <dd>Usuarios, cola de correos e historial de auditoría.</dd>
            </div>
          </dl>
        </div>

        <p className={estilos.creditos}>Programación III · ITLA · 2026</p>
      </aside>

      <main className={estilos.zonaFormulario}>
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
