import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// Cada prueba empieza sin componentes montados, sin sesión guardada y con el fetch real.
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
