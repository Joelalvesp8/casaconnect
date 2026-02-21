
/**
 * Utilitários para trabalhar com fuso horário de São Paulo (GMT-3)
 */

// Obter data/hora atual no fuso de São Paulo
export function getNowInSaoPaulo(): Date {
  // Criar data UTC
  const now = new Date()
  
  // Converter para horário de São Paulo (GMT-3)
  // Subtrair 3 horas do UTC
  const saoPauloTime = new Date(now.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }))
  
  return saoPauloTime
}

// Converter uma data para o fuso de São Paulo
export function toSaoPauloTime(date: Date): Date {
  return new Date(date.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }))
}

// Formatar data no padrão brasileiro
export function formatBrazilianDateTime(date: Date): string {
  return date.toLocaleString('pt-BR', { 
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

// Verificar se uma data agendada já chegou (comparação no fuso de SP)
export function isScheduledDateReached(scheduledDate: Date): boolean {
  const now = getNowInSaoPaulo()
  const scheduled = toSaoPauloTime(scheduledDate)
  
  console.log('Verificação de agendamento:', {
    now: formatBrazilianDateTime(now),
    scheduled: formatBrazilianDateTime(scheduled),
    reached: scheduled <= now
  })
  
  return scheduled <= now
}
