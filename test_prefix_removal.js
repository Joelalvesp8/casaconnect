const testMedia = "data:application/pdf;base64,JVBERi0xLjcNCiWhs8XXDQoxIDAgb2JqDQo8PC9QYWdlcyAyIDAgUiAvVHlwZS9DYXRhbG9n";

console.log('📊 TESTE DE REMOÇÃO DE PREFIXO\n');
console.log('Entrada:', testMedia.substring(0, 100));
console.log('Comprimento:', testMedia.length);

// Lógica atual do scheduler
if (testMedia.startsWith('data:')) {
  const commaIndex = testMedia.indexOf(',');
  if (commaIndex !== -1) {
    const result = testMedia.substring(commaIndex + 1);
    console.log('\n✓ Prefixo removido');
    console.log('Resultado:', result.substring(0, 100));
    console.log('Novo comprimento:', result.length);
  } else {
    console.log('\n⚠️ Formato inesperado - sem vírgula');
  }
} else {
  console.log('\n✓ Sem prefixo - já é base64 puro');
}
