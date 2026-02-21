
/**
 * Utilitários para trabalhar com o timezone de São Paulo (GMT-3)
 */

/**
 * Converte uma data/hora do timezone de São Paulo para UTC
 * @param dateTimeLocal - String no formato "YYYY-MM-DDTHH:mm" (datetime-local input)
 * @returns Date object em UTC
 */
export function saoPauloToUTC(dateTimeLocal: string): Date {
  // Criar data assumindo que é horário de São Paulo
  const date = new Date(dateTimeLocal)
  
  // Obter o offset de São Paulo em minutos (UTC-3 = +180 minutos)
  // Note: São Paulo pode ter horário de verão, mas atualmente não tem desde 2019
  const saoPauloOffset = -180 // GMT-3
  
  // Ajustar para UTC
  const utcTime = date.getTime() - (saoPauloOffset * 60 * 1000) - (date.getTimezoneOffset() * 60 * 1000)
  
  return new Date(utcTime)
}

/**
 * Converte uma data UTC para o timezone de São Paulo
 * @param date - Date object em UTC
 * @returns String no formato "YYYY-MM-DDTHH:mm" para datetime-local input
 */
export function utcToSaoPaulo(date: Date): string {
  // Converter para string no formato ISO com timezone de São Paulo
  const saoPauloDate = new Date(date.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }))
  
  // Formatar para datetime-local input (YYYY-MM-DDTHH:mm)
  const year = saoPauloDate.getFullYear()
  const month = String(saoPauloDate.getMonth() + 1).padStart(2, '0')
  const day = String(saoPauloDate.getDate()).padStart(2, '0')
  const hours = String(saoPauloDate.getHours()).padStart(2, '0')
  const minutes = String(saoPauloDate.getMinutes()).padStart(2, '0')
  
  return `${year}-${month}-${day}T${hours}:${minutes}`
}

/**
 * Obtém a data/hora atual em São Paulo no formato datetime-local
 * @returns String no formato "YYYY-MM-DDTHH:mm"
 */
export function getNowInSaoPaulo(): string {
  const now = new Date()
  return utcToSaoPaulo(now)
}

/**
 * Formata uma data para exibição no formato brasileiro com timezone de São Paulo
 * @param date - Date object
 * @returns String formatada (ex: "19/10/2025 20:30")
 */
export function formatDateTimeBR(date: Date): string {
  return new Date(date).toLocaleString('pt-BR', { 
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}
