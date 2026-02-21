import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkLista3() {
  try {
    console.log('🔍 Investigando campanha "lista 3"...\n');
    
    // Buscar campanha
    const campaign = await prisma.campaign.findFirst({
      where: {
        title: {
          contains: 'lista 3',
          mode: 'insensitive'
        }
      },
      include: {
        contactList: {
          include: {
            contacts: true
          }
        },
        executions: {
          orderBy: {
            startedAt: 'desc'
          }
        },
        dispatches: {
          take: 10
        }
      }
    });

    if (!campaign) {
      console.log('❌ Campanha "lista 3" não encontrada no banco de dados');
      return;
    }

    console.log('📋 INFORMAÇÕES DA CAMPANHA:');
    console.log('─'.repeat(50));
    console.log(`Título: ${campaign.title}`);
    console.log(`Público Alvo: ${campaign.publicoAlvo}`);
    console.log(`Status: ${campaign.status}`);
    console.log(`Tipo: ${campaign.type}`);
    console.log(`Ativa: ${campaign.isActive ? 'Sim' : 'Não'}`);
    console.log(`Tipo de Agendamento: ${campaign.scheduleType}`);
    console.log(`Data Agendada: ${campaign.scheduledDate ? new Date(campaign.scheduledDate).toLocaleString('pt-BR') : 'Não agendada'}`);
    console.log(`Criada em: ${new Date(campaign.createdAt).toLocaleString('pt-BR')}`);
    console.log(`Iniciada em: ${campaign.startedAt ? new Date(campaign.startedAt).toLocaleString('pt-BR') : 'Não iniciada'}`);
    console.log(`Completada em: ${campaign.completedAt ? new Date(campaign.completedAt).toLocaleString('pt-BR') : 'Não completada'}`);
    console.log(`Lista de contatos: ${campaign.contactList?.name || 'N/A'}`);
    
    // Verificar contatos
    console.log('\n👥 CONTATOS DA LISTA:');
    console.log('─'.repeat(50));
    const contacts = campaign.contactList?.contacts || [];
    console.log(`Total de contatos na lista: ${contacts.length}`);
    
    if (contacts.length > 0) {
      const validContacts = contacts.filter(c => c.phone && c.phone.trim() !== '');
      const invalidContacts = contacts.filter(c => !c.phone || c.phone.trim() === '');
      
      console.log(`✅ Contatos válidos (com telefone): ${validContacts.length}`);
      console.log(`❌ Contatos inválidos (sem telefone): ${invalidContacts.length}`);
      
      if (validContacts.length > 0) {
        console.log('\nPrimeiros contatos válidos:');
        validContacts.slice(0, 5).forEach((c, i) => {
          console.log(`  ${i + 1}. ${c.name} - ${c.phone}`);
        });
      }
      
      if (invalidContacts.length > 0) {
        console.log('\nPrimeiros contatos inválidos:');
        invalidContacts.slice(0, 5).forEach((c, i) => {
          console.log(`  ${i + 1}. ${c.name} - (sem telefone)`);
        });
      }
    }

    // Verificar execuções
    console.log('\n📊 HISTÓRICO DE EXECUÇÕES:');
    console.log('─'.repeat(50));
    if (campaign.executions.length === 0) {
      console.log('❌ Nenhuma execução encontrada para esta campanha');
    } else {
      console.log(`Total de execuções: ${campaign.executions.length}\n`);
      campaign.executions.forEach((exec, i) => {
        console.log(`Execução #${i + 1}:`);
        console.log(`  Status: ${exec.status}`);
        console.log(`  Iniciada em: ${new Date(exec.startedAt).toLocaleString('pt-BR')}`);
        console.log(`  Completada em: ${exec.completedAt ? new Date(exec.completedAt).toLocaleString('pt-BR') : 'Em andamento'}`);
        console.log(`  Total processado: ${exec.totalProcessed}`);
        console.log(`  Sucessos: ${exec.successCount}`);
        console.log(`  Falhas: ${exec.failureCount}`);
        if (exec.errorMessage) {
          console.log(`  ⚠️ Erro: ${exec.errorMessage}`);
        }
        console.log('');
      });
    }

    // Verificar disparos
    console.log('\n📤 DISPAROS:');
    console.log('─'.repeat(50));
    console.log(`Total de disparos criados: ${campaign.dispatches.length}`);
    
    if (campaign.dispatches.length > 0) {
      const byStatus = {
        PENDENTE: campaign.dispatches.filter(d => d.status === 'PENDENTE').length,
        ENVIADO: campaign.dispatches.filter(d => d.status === 'ENVIADO').length,
        ENTREGUE: campaign.dispatches.filter(d => d.status === 'ENTREGUE').length,
        FALHADA: campaign.dispatches.filter(d => d.status === 'FALHADA').length,
      };
      
      console.log(`  ⏳ Pendentes: ${byStatus.PENDENTE}`);
      console.log(`  📨 Enviados: ${byStatus.ENVIADO}`);
      console.log(`  ✅ Entregues: ${byStatus.ENTREGUE}`);
      console.log(`  ❌ Falhados: ${byStatus.FALHADA}`);
      
      console.log('\nPrimeiros disparos:');
      campaign.dispatches.slice(0, 5).forEach((d, i) => {
        console.log(`  ${i + 1}. Status: ${d.status} | Tentativas: ${d.retryCount}`);
        if (d.errorMessage) {
          console.log(`     ⚠️ Erro: ${d.errorMessage}`);
        }
      });
    }

    // Verificar mensagem
    console.log('\n💬 CONTEÚDO DA MENSAGEM:');
    console.log('─'.repeat(50));
    console.log(campaign.whatsappMessage || 'Nenhuma mensagem configurada');
    
    if (campaign.whatsappImage) {
      console.log(`\n📎 Mídia anexada: ${campaign.whatsappImage}`);
    }

    // Métricas da campanha
    console.log('\n📈 MÉTRICAS DA CAMPANHA:');
    console.log('─'.repeat(50));
    console.log(`Total de contatos: ${campaign.totalContacts}`);
    console.log(`Enviados: ${campaign.sentCount}`);
    console.log(`Entregues: ${campaign.deliveredCount}`);
    console.log(`Falhas: ${campaign.failedCount}`);
    console.log(`Pendentes: ${campaign.pendingCount}`);
    console.log(`Taxa de sucesso: ${campaign.successRate.toFixed(2)}%`);

    // Diagnóstico final
    console.log('\n🔎 DIAGNÓSTICO:');
    console.log('─'.repeat(50));
    
    const validContactsCount = contacts.filter(c => c.phone && c.phone.trim() !== '').length;
    
    if (campaign.status === 'CANCELADA') {
      console.log('❌ A campanha está CANCELADA');
      if (validContactsCount === 0) {
        console.log('   📌 Motivo provável: Não há contatos válidos com telefone na lista');
        console.log('   📌 Solução: Reimporte a lista com contatos que tenham telefones válidos');
      }
      if (campaign.executions.length > 0) {
        const lastExec = campaign.executions[0];
        if (lastExec.errorMessage) {
          console.log(`   📌 Erro na execução: ${lastExec.errorMessage}`);
        }
      }
    } else if (campaign.status === 'AGENDADA' && campaign.executions.length === 0) {
      console.log('⏰ A campanha está AGENDADA mas ainda não executou');
      if (campaign.scheduledDate) {
        const scheduledDate = new Date(campaign.scheduledDate);
        const now = new Date();
        if (scheduledDate > now) {
          const diff = scheduledDate.getTime() - now.getTime();
          const minutes = Math.floor(diff / 1000 / 60);
          console.log(`   📌 A campanha está agendada para: ${scheduledDate.toLocaleString('pt-BR')}`);
          console.log(`   📌 Faltam aproximadamente ${minutes} minutos para a execução`);
        } else {
          const diff = now.getTime() - scheduledDate.getTime();
          const minutes = Math.floor(diff / 1000 / 60);
          console.log(`   ⚠️ O horário agendado (${scheduledDate.toLocaleString('pt-BR')}) já passou há ${minutes} minutos!`);
          console.log('   📌 Possível problema no scheduler ou worker');
          console.log('   📌 Verifique se o worker está rodando: pm2 status campaign-worker');
        }
      }
      if (!campaign.isActive) {
        console.log('   ⚠️ A campanha NÃO está ativada!');
        console.log('   📌 É necessário ativar a campanha para que ela execute');
      }
    } else if (campaign.status === 'EM_EXECUCAO') {
      console.log('🔄 A campanha está EM EXECUÇÃO');
    } else if (campaign.status === 'CONCLUIDA') {
      console.log('✅ A campanha foi CONCLUÍDA');
    } else if (campaign.status === 'FALHADA') {
      console.log('❌ A campanha FALHOU na execução');
    } else if (campaign.status === 'RASCUNHO') {
      console.log('📝 A campanha está em RASCUNHO');
      console.log('   📌 Ainda não foi agendada nem executada');
    } else if (campaign.status === 'PAUSADA') {
      console.log('⏸️ A campanha está PAUSADA');
    }

  } catch (error) {
    console.error('❌ Erro ao investigar campanha:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkLista3();
