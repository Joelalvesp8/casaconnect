
// Script para testar o processamento de mídia
const testBase64WithPrefix = "data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,UEsDBBQACAgIAFY8";

console.log('\n=== TESTE DE PROCESSAMENTO DE MÍDIA ===\n');

let mediaBase64 = testBase64WithPrefix;

console.log('1. Input original:');
console.log('   Length:', mediaBase64.length);
console.log('   Preview:', mediaBase64.substring(0, 100));
console.log('   Começa com "data:"?', mediaBase64.startsWith('data:'));

console.log('\n2. Aplicando lógica de remoção do prefixo...');

if (mediaBase64 && mediaBase64.startsWith('data:')) {
  const base64Match = mediaBase64.match(/^data:[^;]+;base64,(.+)$/);
  console.log('   Match do regex:', !!base64Match);
  
  if (base64Match && base64Match[1]) {
    const oldLength = mediaBase64.length;
    mediaBase64 = base64Match[1];
    console.log(`   ✓ Prefixo removido! (${oldLength} chars -> ${mediaBase64.length} chars)`);
  } else {
    console.log('   ⚠️ Regex não fez match!');
  }
} else {
  console.log('   ℹ️ Não há prefixo data: para remover');
}

console.log('\n3. Resultado final:');
console.log('   Length:', mediaBase64.length);
console.log('   Preview:', mediaBase64.substring(0, 50));
console.log('   Começa com "data:"?', mediaBase64.startsWith('data:'));

console.log('\n4. Montando body...');
const body = {
  título_campanha: "teste",
  tipo_campanha: "WHATSAPP",
  contato: "5521999999999",
  mensagem_wp: "teste",
  mídia: mediaBase64 || ""
};

console.log('   body.mídia length:', body.mídia.length);
console.log('   body.mídia preview:', body.mídia.substring(0, 50));

console.log('\n5. JSON final:');
console.log(JSON.stringify({
  ...body,
  mídia: body.mídia ? `[${body.mídia.length} chars] ${body.mídia.substring(0, 50)}...` : "VAZIO"
}, null, 2));

console.log('\n=== FIM DO TESTE ===\n');
