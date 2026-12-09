import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { iniciarAutoSync, procesarRetorno } from './sync/drive'

// Primero: si venimos de regreso de Google, guardar el token y limpiar la dirección.
procesarRetorno()
iniciarAutoSync()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
