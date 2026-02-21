import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkCampaign() {
  try {
    // Buscar a campanha pelo nome
    const campaign = await prisma.campaign.findFirst({
      where: {
        title: {
          contains: "Tabela Particular - Cirurgia Geral"
        }
      },
      include: {
        contactList: {
          include: {
            contacts: true
          }
        },
        sector: true,
        executions: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    if (!campaign) {
      console.log('❌ Campanha não encontrada');
      return;
    }

    console.log('\n=== DETALHES DA CAMPANHA ===');
    console.log('ID:', campaign.id);
    console.log('Título:', campaign.title);
    console.log('Público Alvo:', campaign.publicoAlvo);
    console.log('Descrição:', campaign.description);
    console.log('Tipo:', campaign.type);
    console.log('Status:', campaign.status);
    console.log('Criada em:', campaign.createdAt);
    console.log('Executada em:', campaign.startedAt);
    
    console.log('\n=== CONFIGURAÇÃO DE MÍDIA ===');
    console.log('whatsappMessage:', campaign.whatsappMessage ? campaign.whatsappMessage.substring(0, 100) + '...' : 'Nenhuma');
    console.log('whatsappMedia:', campaign.whatsappMedia || 'Nenhum');
    console.log('whatsappMediaType:', campaign.whatsappMediaType || 'Nenhum');
    console.log('whatsappMediaName:', campaign.whatsappMediaName || 'Nenhum');
    console.log('whatsappImage (deprecated):', campaign.whatsappImage || 'Nenhum');
    
    if (campaign.whatsappMedia) {
      console.log('\n✅ PDF ANEXADO ENCONTRADO:');
      console.log('  - Caminho S3:', campaign.whatsappMedia);
      console.log('  - Tipo de mídia:', campaign.whatsappMediaType);
      console.log('  - Nome do arquivo:', campaign.whatsappMediaName);
    } else {
      console.log('\n❌ NENHUM PDF ANEXADO À CAMPANHA');
    }

    console.log('\n=== LISTA DE CONTATOS ===');
    if (campaign.contactList) {
      console.log('Nome da lista:', campaign.contactList.name);
      console.log('Total de contatos:', campaign.contactList.totalCount);
      console.log('Contatos válidos:', campaign.contactList.validCount);
    }

    console.log('\n=== SETOR ===');
    if (campaign.sector) {
      console.log('Nome:', campaign.sector.name);
      console.log('Token:', campaign.sector.token);
    }

    // Verificar execuções
    console.log('\n=== EXECUÇÕES ===');
    if (campaign.executions && campaign.executions.length > 0) {
      console.log(`Encontradas ${campaign.executions.length} execuções:`);
      campaign.executions.forEach((exec, idx) => {
        console.log(`\n  Execução ${idx + 1}:`);
        console.log('  - Status:', exec.status);
        console.log('  - Iniciada em:', exec.startedAt);
        console.log('  - Completada em:', exec.completedAt);
        console.log('  - Erro:', exec.errorMessage || 'Nenhum');
      });
    }

  } catch (error) {
    console.error('Erro ao verificar campanha:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkCampaign();
