import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/noto-sans-kr'
import { App } from './App'
import { StoreProvider } from './store'
import './style.css'

createRoot(document.getElementById('root')).render(
  <BrowserRouter basename={import.meta.env.BASE_URL}>
    <StoreProvider><App /></StoreProvider>
  </BrowserRouter>,
)
