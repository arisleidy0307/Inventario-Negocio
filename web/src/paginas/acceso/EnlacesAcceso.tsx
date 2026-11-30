import { Link } from 'react-router-dom'

type Destino = 'inicio' | 'registro' | 'recuperar' | 'restablecer' | 'reenviar'

const ENLACES: Record<Destino, { ruta: string; texto: string }> = {
  inicio: { ruta: '/iniciar-sesion', texto: 'Volver a iniciar sesión' },
  registro: { ruta: '/registro', texto: 'Crear cuenta' },
  recuperar: { ruta: '/recuperar-contrasena', texto: '¿Olvidaste tu contraseña?' },
  restablecer: { ruta: '/restablecer-contrasena', texto: 'Ya tengo un código' },
  reenviar: { ruta: '/reenviar-activacion', texto: 'Reenviar el correo de activación' },
}

/** Enlaces al pie de las páginas públicas. */
export function EnlacesAcceso({ destinos }: { destinos: Destino[] }) {
  return (
    <>
      {destinos.map((destino) => (
        <Link key={destino} to={ENLACES[destino].ruta}>
          {ENLACES[destino].texto}
        </Link>
      ))}
    </>
  )
}
