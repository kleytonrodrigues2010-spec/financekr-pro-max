import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
)

// Atualização forçada: sem isso o iPhone segurava a versão antiga do app
// (cache-first) e a publicação nova parecia não ter chegado.
if ('serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller)
  let reloading = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Só recarrega quando uma versão NOVA assume o controle (não na 1ª instalação).
    if (!hadController || reloading) return
    reloading = true
    window.location.reload()
  })
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' })
      .then((reg) => {
        const check = () => { void reg.update().catch(() => { /* offline é bônus */ }) }
        check()
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') check()
        })
        // 🔄 Atualizador automático: confere a cada 30 min (se ligado na Adm)
        setInterval(() => {
          try {
            const m = JSON.parse(localStorage.getItem('financekr-max-master-v1') || '{}')
            if (m?.adm?.autoUpdate === false) return
          } catch { /* padrão: ligado */ }
          check()
        }, 30 * 60 * 1000)
      })
      .catch(() => { /* offline é bônus */ })
  })
}
