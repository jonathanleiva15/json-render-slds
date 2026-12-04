import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { installDemoApi } from './api'
import './demo.css'

installDemoApi()
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
