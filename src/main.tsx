import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
// Kit visual de Patio Apps: se copia sin editar (ver src/patio-ui/GUIA.md).
import './patio-ui/css/fonts.css'
import './patio-ui/css/patio.css'
// Lo propio de esta app.
import './app.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
