import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/global.css'
import '../standalone.css'
import '../lib/appTheme.css'
import { applySavedTheme } from '../lib/appTheme'
import { registerInstalledApp } from '../standalone'
import PlannerApp from './PlannerApp.tsx'

applySavedTheme()
registerInstalledApp()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PlannerApp />
  </StrictMode>,
)
