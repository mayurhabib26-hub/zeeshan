import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import '@fontsource-variable/sora'
import '@fontsource-variable/inter'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import { App } from './App'
import { TooltipProvider } from './components/ui'
import { MissionProvider } from './mission/context'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user"><HashRouter><TooltipProvider delayDuration={250}><MissionProvider><App /></MissionProvider></TooltipProvider></HashRouter></MotionConfig>,
)
