import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
// @ts-ignore: side-effect import of CSS without type declarations
import './index.css'
import { BrowserRouter } from 'react-router-dom'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
