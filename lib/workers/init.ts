
import { campaignScheduler } from './campaign-scheduler'

let isInitialized = false

export function initializeWorkers() {
  if (isInitialized) {
    return
  }

  // Só inicializar no servidor (não no cliente)
  if (typeof window === 'undefined') {
    console.log('🚀 Inicializando workers do servidor...')
    campaignScheduler.start()
    isInitialized = true
    
    // Garantir que o worker seja parado quando o processo terminar
    process.on('SIGTERM', () => {
      console.log('🛑 Parando workers...')
      campaignScheduler.stop()
    })
    
    process.on('SIGINT', () => {
      console.log('🛑 Parando workers...')
      campaignScheduler.stop()
    })
  }
}
