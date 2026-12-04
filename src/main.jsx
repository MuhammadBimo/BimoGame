import '@fontsource-variable/nunito'
import '@fontsource/mochiy-pop-one/latin-400.css'
// font per dunia game: file hanya diunduh bila dipakai di halaman
import '@fontsource/bagel-fat-one/latin-400.css'
import '@fontsource/lilita-one/latin-400.css'
import '@fontsource/m-plus-rounded-1c/latin-500.css'
import '@fontsource/m-plus-rounded-1c/latin-800.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/cormorant-garamond/latin-700.css'
import '@fontsource/cormorant-garamond/latin-600-italic.css'
import '@fontsource/special-elite/latin-400.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/app/App'
import '@/styles/index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
