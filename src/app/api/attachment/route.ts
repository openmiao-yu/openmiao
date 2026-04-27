import { NextRequest, NextResponse } from 'next/server';
import { S3Storage } from 'coze-coding-dev-sdk';
import { getSupabaseClient } from '@/storage/database/supabase-client';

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

// 生成知识编号
function generateDocCode(id: number): string {
  return `KB${String(id).padStart(6, '0')}`;
}

// POST - 上传附件（同时保存到知识库）
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll('files') as File[];
    const category = formData.get('category') as string || '课程附件';
    const courseId = formData.get('courseId') as string | null;
    const courseName = formData.get('courseName') as string | null;

    if (files.length === 0) {
      return NextResponse.json({ error: '请选择要上传的文件' }, { status: 400 });
    }

    const supabase = getSupabaseClient();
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

        // 保留原始文件名
        const originalFilename = file.name;
        const safeName = originalFilename.replace(/[^a-zA-Z0-9.-]/g, '_');
        const fileName = `attachments/${Date.now()}_${safeName}`;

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

        // 获取最大文档ID用于生成编号
        const { data: maxData } = await supabase
          .from('documents')
          .select('id')
          .order('id', { ascending: false })
          .limit(1);
        
        const nextId = (maxData?.[0]?.id || 0) + 1;
        const docCode = generateDocCode(nextId);

        // 保存到知识库
        const docTitle = courseName ? `${courseName} - ${originalFilename}` : originalFilename.replace(/\.[^/.]+$/, '');
        const docContent = `课程附件\n来源课程ID: ${courseId || '未知'}\n上传时间: ${new Date().toLocaleString('zh-CN')}\n原始文件名: ${originalFilename}`;

        const { data: docData, error: docError } = await supabase
          .from('documents')
          .insert({
            title: docTitle,
            content: docContent,
            category: category,
            file_url: fileUrl,
            original_filename: originalFilename,
            file_type: ext.slice(1),
            doc_code: docCode,
            is_active: true,
            tags: courseId ? `课程附件,课程ID:${courseId}` : '课程附件',
          })
          .select()
          .single();

        if (docError) {
          console.error('[Attachment] Save to documents failed:', docError);
          // 即使保存到知识库失败，也返回文件上传成功
        }

        results.push({
          id: docData?.id || null,
          file_url: fileUrl,
          original_filename: originalFilename,
          file_type: ext.slice(1),
          file_size: buffer.length,
          doc_code: docData?.doc_code || null,
          saved_to_knowledge: !docError,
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
      message: `成功上传 ${results.length} 个文件并保存到知识库`,
    });

  } catch (error) {
    console.error('Attachment upload error:', error);
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : '上传失败' 
    }, { status: 500 });
  }
}
