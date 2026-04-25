import { NextRequest, NextResponse } from 'next/server';
import { S3Storage } from 'coze-coding-dev-sdk';
import mammoth from 'mammoth';
// PDF 解析（动态导入避免 ESM 问题）
import * as XLSX from 'xlsx';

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

// 扩展名到文件信息的映射
const EXT_TO_INFO: Record<string, { mime: string; parser: string }> = {
  '.pdf': { mime: 'application/pdf', parser: 'pdf' },
  '.docx': { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', parser: 'docx' },
  '.doc': { mime: 'application/msword', parser: 'doc' },
  '.xlsx': { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', parser: 'xlsx' },
  '.xls': { mime: 'application/vnd.ms-excel', parser: 'xls' },
  '.txt': { mime: 'text/plain', parser: 'txt' },
};

// 从文件名获取扩展名
function getFileExtension(filename: string): string {
  const match = filename.match(/\.[^.]+$/);
  return match ? match[0].toLowerCase() : '';
}

// 获取文件信息
function getFileInfo(filename: string, mimeType: string): { mime: string; ext: string; parser: string } | null {
  // 优先使用扩展名
  const ext = getFileExtension(filename);
  const extInfo = EXT_TO_INFO[ext];
  if (extInfo) {
    return { ...extInfo, ext };
  }
  
  // 后备 MIME 检测
  const mime = mimeType || '';
  for (const [e, info] of Object.entries(EXT_TO_INFO)) {
    if (info.mime === mime) {
      return { ...info, ext: e };
    }
  }
  
  return null;
}

// 解析 PDF 内容
async function parsePdf(buffer: Buffer): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require('pdf-parse');
    const data = await pdfParse(buffer);
    return data.text;
  } catch (error) {
    console.error('PDF parse error:', error);
    throw new Error('PDF 文件解析失败');
  }
}

// 解析 Word 文档
async function parseDocx(buffer: Buffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  } catch (error) {
    console.error('DOCX parse error:', error);
    throw new Error('Word 文档解析失败');
  }
}

// 解析 Excel
async function parseExcel(buffer: Buffer): Promise<string> {
  try {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheets: string[] = [];

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_csv(sheet);
      if (data.trim()) {
        sheets.push(`【Sheet: ${sheetName}】\n${data}`);
      }
    }

    return sheets.join('\n\n');
  } catch (error) {
    console.error('Excel parse error:', error);
    throw new Error('Excel 文件解析失败');
  }
}

// 解析纯文本
async function parseTxt(buffer: Buffer): Promise<string> {
  return buffer.toString('utf-8');
}

// 主上传处理
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const title = formData.get('title') as string;
    const category = formData.get('category') as string;

    if (!file) {
      return NextResponse.json({ error: '请选择要上传的文件' }, { status: 400 });
    }

    // 检查文件类型（优先使用扩展名）
    const fileInfo = getFileInfo(file.name, file.type);
    if (!fileInfo) {
      return NextResponse.json({ 
        error: '不支持的文件类型。支持的格式：PDF、Word (.doc/.docx)、Excel (.xls/.xlsx)、文本文件 (.txt)' 
      }, { status: 400 });
    }

    // 读取文件内容
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 解析文件内容
    let content = '';
    switch (fileInfo.parser) {
      case 'pdf':
        content = await parsePdf(buffer);
        break;
      case 'docx':
      case 'doc':
        content = await parseDocx(buffer);
        break;
      case 'xlsx':
      case 'xls':
        content = await parseExcel(buffer);
        break;
      case 'txt':
        content = await parseTxt(buffer);
        break;
      default:
        return NextResponse.json({ error: '不支持的文件格式' }, { status: 400 });
    }

    // 清理内容（去除多余空白）
    content = content.replace(/\s+/g, ' ').trim();

    if (!content.trim()) {
      return NextResponse.json({ error: '文件内容为空，无法提取' }, { status: 400 });
    }

    // 生成文件标题（如果未提供）
    const docTitle = title || file.name.replace(/\.[^/.]+$/, '');

    // 上传文件到对象存储
    const fileKey = await storage.uploadFile({
      fileContent: buffer,
      fileName: `documents/${Date.now()}_${file.name}`,
      contentType: fileInfo.mime,
    });

    // 生成签名 URL（有效期 7 天）
    const fileUrl = await storage.generatePresignedUrl({
      key: fileKey,
      expireTime: 604800,
    });

    // 保存到数据库
    const { getSupabaseClient } = await import('@/storage/database/supabase-client');
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from('documents')
      .insert({
        title: docTitle,
        content: content,
        category: category || '文档上传',
      })
      .select()
      .single();

    if (error) throw new Error(`保存文档失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      data: {
        id: data.id,
        title: docTitle,
        category: category || '文档上传',
        file_url: fileUrl,
        file_name: file.name,
        content_length: content.length,
        created_at: data.created_at,
      }
    });

  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '文件上传失败' },
      { status: 500 }
    );
  }
}
