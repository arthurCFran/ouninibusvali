// main: inicializa a aplicação React no elemento root.

// Importações principais: ./App, ./styles/index.css, react, react-dom/client.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
)
