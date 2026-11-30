import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { ProveedorSesion } from './sesion/ProveedorSesion'
import './estilos/variables.css'
import './estilos/base.css'

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    {/* Adelanta el comportamiento de React Router 7 y quita sus avisos en la consola */}
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ProveedorSesion>
        <App />
      </ProveedorSesion>
    </BrowserRouter>
  </StrictMode>,
)
