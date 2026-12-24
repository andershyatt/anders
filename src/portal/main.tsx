import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/global.css'
import '../standalone.css'
import '../lib/appTheme.css'
import { applySavedTheme } from '../lib/appTheme'
import PortalApp from './PortalApp.tsx'

applySavedTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PortalApp />
  </StrictMode>,
)
