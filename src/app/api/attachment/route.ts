import { NextRequest, NextResponse } from 'next/server';
import { S3Storage } from 'coze-coding-dev-sdk';

export const runtime = 'nodejs';
export const maxDuration = 60;

// 初始化存储
const storage = new S3Storage({
  endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
  accessKey: "",
  secretKey: "",
  bucketName: process.env.COZE_BUCKET_NAME,
  region: "cn-beijing",
});

// 扩展名到 MIME 类型的映射
const EXT_TO_MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xls': 'application/vnd.ms-excel',
  '.csv': 'text/csv',
  '.txt': 'text/plain',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

// 支持的文件类型
const SUPPORTED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.xlsx', '.xls', '.csv', '.txt', '.jpg', '.jpeg', '.png', '.gif', '.webp'];

// POST - 上传附件
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll('files') as File[];

    if (files.length === 0) {
      return NextResponse.json({ error: '请选择要上传的文件' }, { status: 400 });
    }

    const results = [];
    const errors = [];

    for (const file of files) {
      try {
        // 检查文件类型
        const ext = '.' + file.name.split('.').pop()?.toLowerCase();
        if (!SUPPORTED_EXTENSIONS.includes(ext)) {
          throw new Error(`不支持的文件类型: ${file.name}，支持的类型：PDF、Word、Excel、图片`);
        }

        // 读取文件内容
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // 生成文件名
        const timestamp = Date.now();
        const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
        const fileName = `attachments/${timestamp}_${safeName}`;

        // 获取 MIME 类型
        const mimeType = EXT_TO_MIME[ext] || 'application/octet-stream';

        // 上传文件到对象存储
        const fileKey = await storage.uploadFile({
          fileContent: buffer,
          fileName: fileName,
          contentType: mimeType,
        });

        // 生成签名 URL（有效期 30 天）
        const fileUrl = await storage.generatePresignedUrl({
          key: fileKey,
          expireTime: 2592000,
        });

        results.push({
          file_url: fileUrl,
          original_filename: file.name,
          file_type: ext.slice(1),
          file_size: buffer.length,
        });
      } catch (err) {
        errors.push(`${file.name}: ${err instanceof Error ? err.message : '未知错误'}`);
      }
    }

    if (results.length === 0) {
      return NextResponse.json({ 
        success: false,
        error: `所有文件上传失败: ${errors.join(', ')}` 
      }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      data: results,
      errors: errors.length > 0 ? errors : undefined,
    });

  } catch (error) {
    console.error('Attachment upload error:', error);
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : '上传失败' 
    }, { status: 500 });
  }
}
