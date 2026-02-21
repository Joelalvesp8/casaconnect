import { PrismaClient } from '@prisma/client';
import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

function createS3Client() {
  return new S3Client({
    region: process.env.AWS_REGION || 'us-east-1',
    credentials: process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
      ? {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        }
      : undefined,
  });
}

async function generateS3SignedUrl(s3Key) {
  const s3Client = createS3Client();
  const bucketName = process.env.AWS_BUCKET_NAME;

  if (!bucketName) {
    throw new Error('AWS_BUCKET_NAME não configurado');
  }

  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: s3Key,
  });

  const signedUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
  return signedUrl;
}

async function uploadFileToS3(fileBuffer, fileName, contentType) {
  const s3Client = createS3Client();
  const bucketName = process.env.AWS_BUCKET_NAME;
  const folderPrefix = process.env.AWS_FOLDER_PREFIX || '';

  if (!bucketName) {
    throw new Error('AWS_BUCKET_NAME não configurado');
  }

  const timestamp = Date.now();
  const s3Key = `${folderPrefix}uploads/${timestamp}-${fileName}`;

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: s3Key,
    Body: fileBuffer,
    ContentType: contentType,
  });

  await s3Client.send(command);
  return s3Key;
}

async function executeCampaign() {
  try {
    const campaignId = 'cmhfc4csg0003qnqi23vrau4g';
    
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
      include: {
        contactList: {
          include: {
            contacts: true
          }
        },
        sector: true
      }
    });

    if (!campaign) {
      console.log('❌ Campanha não encontrada');
      return;
    }

    console.log('✅ Campanha encontrada:', campaign.title);
    console.log('');
    
    console.log('=== VERIFICANDO MÍDIA ===');
    console.log('whatsappMedia:', campaign.whatsappMedia ? campaign.whatsappMedia.substring(0, 100) + '...' : 'NENHUMA');
    console.log('whatsappMediaType:', campaign.whatsappMediaType || 'NENHUM');
    console.log('whatsappMediaName:', campaign.whatsappMediaName || 'NENHUM');
    console.log('');
    
    let mediaUrl = null;
    let mediaS3Path = null;
    
    if (campaign.whatsappMedia) {
      if (campaign.whatsappMedia.startsWith('data:')) {
        console.log('📦 Mídia está em BASE64 - precisa fazer upload para S3');
        
        const base64Match = campaign.whatsappMedia.match(/^data:([^;]+);base64,(.+)$/);
        
        if (base64Match) {
          const [, contentType, base64Data] = base64Match;
          const fileBuffer = Buffer.from(base64Data, 'base64');
          
          console.log('📤 Fazendo upload para S3...');
          const s3Path = await uploadFileToS3(fileBuffer, campaign.whatsappMediaName || 'arquivo', contentType);
          
          console.log('✅ Upload concluído! Caminho S3:', s3Path);
          
          await prisma.campaign.update({
            where: { id: campaignId },
            data: {
              whatsappMedia: s3Path
            }
          });
          
          console.log('✅ Campanha atualizada com caminho S3');
          
          mediaS3Path = s3Path;
        }
      } else {
        console.log('☁️ Mídia já está no S3:', campaign.whatsappMedia);
        mediaS3Path = campaign.whatsappMedia;
      }
      
      if (mediaS3Path) {
        console.log('🔗 Gerando URL assinada...');
        mediaUrl = await generateS3SignedUrl(mediaS3Path);
        console.log('✅ URL gerada:', mediaUrl.substring(0, 100) + '...');
      }
    }
    
    console.log('');
    console.log('=== JSON QUE SERÁ ENVIADO AO WEBHOOK ===');
    console.log('');
    
    for (const contact of campaign.contactList.contacts) {
      const message = campaign.whatsappMessage?.replace('{nome}', contact.name) || '';
      
      const payload = {
        título_campanha: campaign.title,
        tipo_campanha: campaign.type,
        contato: contact.phone,
        text: message,
        setor: campaign.sector?.name || '',
        token: campaign.sector?.token || '',
        ...(mediaUrl && campaign.whatsappMediaType && {
          type: campaign.whatsappMediaType,
          file: mediaUrl,
          docName: campaign.whatsappMediaName
        })
      };
      
      console.log(JSON.stringify(payload, null, 2));
    }
    
  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await prisma.$disconnect();
  }
}

executeCampaign();
