
/**
 * Gerador de templates HTML para emails
 * Converte texto e imagem em HTML formatado com suporte a variáveis
 */

interface EmailTemplateOptions {
  subject: string
  bodyText: string
  imageUrl?: string
  senderName?: string
  trackingPixelUrl?: string
  variables?: Record<string, string>
}

/**
 * Gera HTML completo para email a partir de texto e imagem
 */
export function generateEmailHTML(options: EmailTemplateOptions): string {
  const {
    bodyText,
    imageUrl,
    senderName = 'Nossa Equipe',
    trackingPixelUrl,
    variables = {}
  } = options

  // Substituir variáveis no texto
  let processedText = bodyText

  // Substituir variáveis padrão
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'gi')
    processedText = processedText.replace(regex, value)
  })

  // Converter quebras de linha em parágrafos HTML
  const paragraphs = processedText
    .split('\n')
    .filter(p => p.trim())
    .map(p => `<p style="margin: 0 0 16px 0; line-height: 1.6;">${p.trim()}</p>`)
    .join('')

  // Template HTML responsivo e profissional
  const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${options.subject}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      font-size: 16px;
      line-height: 1.6;
      color: #333333;
      background-color: #f5f5f5;
    }
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
    }
    .email-header {
      padding: 32px 24px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: #ffffff;
      text-align: center;
    }
    .email-body {
      padding: 32px 24px;
    }
    .email-image {
      width: 100%;
      max-width: 100%;
      height: auto;
      display: block;
      margin: 0 0 24px 0;
      border-radius: 8px;
    }
    .email-footer {
      padding: 24px;
      text-align: center;
      font-size: 14px;
      color: #666666;
      background-color: #f9f9f9;
      border-top: 1px solid #e0e0e0;
    }
    @media only screen and (max-width: 600px) {
      .email-header {
        padding: 24px 16px;
      }
      .email-body {
        padding: 24px 16px;
      }
    }
  </style>
</head>
<body>
  <div class="email-container">
    <!-- Header -->
    <div class="email-header">
      <h1 style="margin: 0; font-size: 28px; font-weight: 600;">${senderName}</h1>
    </div>
    
    <!-- Body -->
    <div class="email-body">
      ${imageUrl ? `<img src="${imageUrl}" alt="Imagem da campanha" class="email-image" />` : ''}
      
      ${paragraphs}
    </div>
    
    <!-- Footer -->
    <div class="email-footer">
      <p style="margin: 0 0 8px 0;">Enviado por ${senderName}</p>
      <p style="margin: 0; font-size: 12px; color: #999999;">
        Se você não deseja mais receber estes emails, 
        <a href="#" style="color: #667eea; text-decoration: none;">clique aqui</a>.
      </p>
    </div>
  </div>
  
  ${trackingPixelUrl ? `<!-- Tracking Pixel -->\n  <img src="${trackingPixelUrl}" width="1" height="1" style="display:none;" alt="" />` : ''}
</body>
</html>
  `.trim()

  return html
}

/**
 * Substitui variáveis no texto
 */
export function replaceVariables(
  text: string,
  contact: {
    name: string
    email?: string
    phone?: string
    metadata?: Record<string, any>
  }
): Record<string, string> {
  const variables: Record<string, string> = {
    nome: contact.name,
    name: contact.name,
    email: contact.email || '',
    telefone: contact.phone || '',
    phone: contact.phone || ''
  }

  // Adicionar variáveis do metadata
  if (contact.metadata && typeof contact.metadata === 'object') {
    Object.entries(contact.metadata).forEach(([key, value]) => {
      variables[key] = String(value || '')
    })
  }

  return variables
}

/**
 * Extrai nomes de variáveis de um texto
 */
export function extractVariables(text: string): string[] {
  const regex = /\{\{([^}]+)\}\}/g
  const variables: string[] = []
  let match

  while ((match = regex.exec(text)) !== null) {
    const varName = match[1].trim()
    if (!variables.includes(varName)) {
      variables.push(varName)
    }
  }

  return variables
}
