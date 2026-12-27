import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/global.css'
import '../lib/appTheme.css'
import { applySavedTheme } from '../lib/appTheme'
import PayApp from './PayApp.tsx'

applySavedTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PayApp />
  </StrictMode>,
)
