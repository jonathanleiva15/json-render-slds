import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { instalarApiDemo } from './api'
import './demo.css'

instalarApiDemo()
createRoot(document.getElementById('raiz')!).render(<StrictMode><App /></StrictMode>)
