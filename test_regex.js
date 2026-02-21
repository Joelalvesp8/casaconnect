// Simular a string base64 que está vindo do banco
const mediaBase64 = "data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,UEsDBBQACAgIAFY8"

console.log('🔍 Testando regex...')
console.log('String original length:', mediaBase64.length)
console.log('String original:', mediaBase64)
console.log('Começa com "data:"?', mediaBase64.startsWith('data:'))

// Regex que estamos usando no código
const base64Match = mediaBase64.match(/^data:[^;]+;base64,(.+)$/)

console.log('\n📊 Resultado do match:')
console.log('Match encontrado?', !!base64Match)
console.log('Match completo:', base64Match)

if (base64Match && base64Match[1]) {
  console.log('\n✅ Regex funcionou!')
  console.log('Base64 extraído:', base64Match[1])
  console.log('Length:', base64Match[1].length)
} else {
  console.log('\n❌ Regex NÃO funcionou!')
  
  // Tentar um método alternativo
  console.log('\n🔧 Tentando método alternativo...')
  const dataIndex = mediaBase64.indexOf(',')
  if (dataIndex !== -1) {
    const extracted = mediaBase64.substring(dataIndex + 1)
    console.log('Base64 extraído (alternativo):', extracted)
    console.log('Length:', extracted.length)
  }
}
