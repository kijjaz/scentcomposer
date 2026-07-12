import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import HelpPage from './components/HelpPage.tsx'

const isHelp = window.location.search.includes('page=help') || window.location.hash === '#help';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isHelp ? <HelpPage /> : <App />}
  </StrictMode>,
)
