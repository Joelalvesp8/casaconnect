
import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { Readable } from 'stream'

// Criar cliente S3
function createS3Client() {
  return new S3Client({
    region: process.env.AWS_REGION || 'us-east-1',
    credentials: process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
      ? {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        }
      : undefined,
  })
}

// Converter stream para buffer
async function streamToBuffer(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = []
  return new Promise((resolve, reject) => {
    stream.on('data', (chunk) => chunks.push(Buffer.from(chunk)))
    stream.on('error', (err) => reject(err))
    stream.on('end', () => resolve(Buffer.concat(chunks)))
  })
}

// Baixar arquivo do S3 e converter para base64
export async function downloadS3FileAsBase64(s3Key: string): Promise<string> {
  try {
    const s3Client = createS3Client()
    const bucketName = process.env.AWS_BUCKET_NAME

    if (!bucketName) {
      throw new Error('AWS_BUCKET_NAME não configurado')
    }

    console.log('Baixando arquivo do S3:', {
      bucket: bucketName,
      key: s3Key
    })

    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: s3Key,
    })

    const response = await s3Client.send(command)

    if (!response.Body) {
      throw new Error('Arquivo não encontrado no S3')
    }

    // Converter stream para buffer
    const buffer = await streamToBuffer(response.Body as Readable)

    // Converter buffer para base64
    const base64 = buffer.toString('base64')

    console.log('Arquivo convertido para base64:', {
      tamanho: buffer.length,
      base64Length: base64.length,
      contentType: response.ContentType
    })

    return base64
  } catch (error) {
    console.error('Erro ao baixar arquivo do S3:', error)
    throw error
  }
}

// Gerar URL assinada para download de arquivo do S3
export async function generateS3SignedUrl(s3Key: string, expiresInSeconds: number = 3600): Promise<string> {
  try {
    const s3Client = createS3Client()
    const bucketName = process.env.AWS_BUCKET_NAME

    if (!bucketName) {
      throw new Error('AWS_BUCKET_NAME não configurado')
    }

    console.log('Gerando URL assinada do S3:', {
      bucket: bucketName,
      key: s3Key,
      expiresIn: expiresInSeconds
    })

    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: s3Key,
    })

    // Gerar URL assinada válida por 1 hora (ou tempo especificado)
    const signedUrl = await getSignedUrl(s3Client, command, { expiresIn: expiresInSeconds })

    console.log('URL assinada gerada com sucesso')

    return signedUrl
  } catch (error) {
    console.error('Erro ao gerar URL assinada do S3:', error)
    throw error
  }
}

// Extrair nome do arquivo do caminho S3
export function extractFileNameFromS3Path(s3Path: string): string {
  // Exemplos de caminhos S3:
  // "6183/uploads/1730380000000-documento.pdf"
  // "uploads/arquivo.png"
  const parts = s3Path.split('/')
  const fileName = parts[parts.length - 1]
  
  // Remover timestamp se presente (formato: 1234567890-nome.ext)
  const match = fileName.match(/^\d+-(.+)$/)
  if (match) {
    return match[1] // Retorna apenas "nome.ext"
  }
  
  return fileName
}

// Identificar tipo de arquivo baseado na extensão
export function identifyFileType(fileName: string): 'image' | 'video' | 'document' {
  const extension = fileName.split('.').pop()?.toLowerCase() || ''
  
  // Tipos de imagem
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg']
  if (imageExtensions.includes(extension)) {
    return 'image'
  }
  
  // Tipos de vídeo
  const videoExtensions = ['mp4', 'avi', 'mov', 'wmv', 'flv', 'mkv', 'webm']
  if (videoExtensions.includes(extension)) {
    return 'video'
  }
  
  // Tudo mais é documento
  return 'document'
}

// Verificar se uma URL é um caminho S3
export function isS3Path(url: string): boolean {
  // Padrões típicos de S3:
  // - "6183/uploads/..."
  // - "uploads/..."
  // - Não começa com http:// ou https://
  return !url.startsWith('http://') && !url.startsWith('https://') && url.includes('uploads/')
}

// Fazer upload de arquivo para o S3
export async function uploadFileToS3(fileBuffer: Buffer, fileName: string, contentType: string): Promise<string> {
  try {
    const s3Client = createS3Client()
    const bucketName = process.env.AWS_BUCKET_NAME
    const folderPrefix = process.env.AWS_FOLDER_PREFIX || ''

    if (!bucketName) {
      throw new Error('AWS_BUCKET_NAME não configurado')
    }

    // Gerar nome único do arquivo com timestamp
    const timestamp = Date.now()
    const s3Key = `${folderPrefix}uploads/${timestamp}-${fileName}`

    console.log('Fazendo upload para S3:', {
      bucket: bucketName,
      key: s3Key,
      size: fileBuffer.length,
      contentType
    })

    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: s3Key,
      Body: fileBuffer,
      ContentType: contentType,
    })

    await s3Client.send(command)

    console.log('Upload concluído com sucesso')

    // Retornar o caminho S3 (sem o bucket, apenas o key)
    return s3Key
  } catch (error) {
    console.error('Erro ao fazer upload para S3:', error)
    throw error
  }
}

/**
 * Lista todos os arquivos no S3
 */
export async function listS3Files(): Promise<Array<{ key: string; size: number; lastModified: Date }>> {
  try {
    const bucketName = process.env.AWS_BUCKET_NAME
    const folderPrefix = process.env.AWS_FOLDER_PREFIX || ''
    const s3Client = createS3Client()

    const { ListObjectsV2Command } = await import('@aws-sdk/client-s3')

    const command = new ListObjectsV2Command({
      Bucket: bucketName,
      Prefix: `${folderPrefix}uploads/`
    })

    const response = await s3Client.send(command)

    if (!response.Contents) {
      return []
    }

    return response.Contents.map(obj => ({
      key: obj.Key || '',
      size: obj.Size || 0,
      lastModified: obj.LastModified || new Date()
    }))
  } catch (error) {
    console.error('Erro ao listar arquivos do S3:', error)
    throw error
  }
}

/**
 * Deletar arquivo do S3
 */
export async function deleteS3File(s3Key: string): Promise<void> {
  try {
    const bucketName = process.env.AWS_BUCKET_NAME
    const s3Client = createS3Client()

    const { DeleteObjectCommand } = await import('@aws-sdk/client-s3')

    const command = new DeleteObjectCommand({
      Bucket: bucketName,
      Key: s3Key
    })

    await s3Client.send(command)

    console.log('Arquivo deletado do S3:', s3Key)
  } catch (error) {
    console.error('Erro ao deletar arquivo do S3:', error)
    throw error
  }
}

/**
 * Obter tamanho de um arquivo no S3
 */
export async function getS3FileSize(s3Key: string): Promise<number> {
  try {
    const bucketName = process.env.AWS_BUCKET_NAME
    const s3Client = createS3Client()

    const { HeadObjectCommand } = await import('@aws-sdk/client-s3')

    const command = new HeadObjectCommand({
      Bucket: bucketName,
      Key: s3Key
    })

    const response = await s3Client.send(command)

    return response.ContentLength || 0
  } catch (error) {
    console.error('Erro ao obter tamanho do arquivo no S3:', error)
    return 0
  }
}
