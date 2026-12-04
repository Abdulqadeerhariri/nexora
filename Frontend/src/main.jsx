import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import './styles/global.css'
import './styles/variables.css'
import './styles/utilities.css'
import App from './App.jsx'

const savedTheme = localStorage.getItem('nexora-theme')
if (savedTheme === 'dark') {
  document.documentElement.dataset.theme = 'dark'
} else {
  delete document.documentElement.dataset.theme
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
