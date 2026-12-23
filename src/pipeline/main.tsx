import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/global.css'
import '../standalone.css'
import '../lib/appTheme.css'
import { applySavedTheme } from '../lib/appTheme'
import { registerInstalledApp } from '../standalone'
import PipelineApp from './PipelineApp.tsx'
import './pipeline.css'

applySavedTheme()
registerInstalledApp()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PipelineApp />
  </StrictMode>,
)
