import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { startKeepalive } from './keepalive.ts'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Only the deployed build runs on a host that pauses when idle.
if (import.meta.env.PROD) startKeepalive()
