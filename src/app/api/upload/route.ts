import { NextRequest, NextResponse } from 'next/server';
import { S3Storage } from 'coze-coding-dev-sdk';
import mammoth from 'mammoth';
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
  '.csv': { mime: 'text/csv', parser: 'csv' },
  '.txt': { mime: 'text/plain', parser: 'txt' },
};

// 从文件名获取扩展名
function getFileExtension(filename: string): string {
  const match = filename.match(/\.[^.]+$/);
  return match ? match[0].toLowerCase() : '';
}

// 获取文件信息
function getFileInfo(filename: string, mimeType: string): { mime: string; ext: string; parser: string } | null {
  const ext = getFileExtension(filename);
  const extInfo = EXT_TO_INFO[ext];
  if (extInfo) {
    return { ...extInfo, ext };
  }
  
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
    // mammoth 需要 ArrayBuffer 格式
    const arrayBuffer = new Uint8Array(buffer).buffer as ArrayBuffer;
    
    // 同时提取纯文本和 HTML（保留格式）
    const result = await mammoth.extractRawText({ arrayBuffer });
    
    // 返回纯文本用于知识库搜索
    if (result.value && result.value.trim()) {
      return result.value;
    }
    
    // 如果纯文本为空，尝试 HTML 转换
    const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
    // 从 HTML 中提取纯文本
    const textFromHtml = htmlResult.value
      .replace(/<[^>]+>/g, ' ')  // 移除 HTML 标签
      .replace(/\s+/g, ' ')        // 合并多个空格
      .trim();
    
    return textFromHtml || result.value;
  } catch (error) {
    console.error('DOCX parse error:', error);
    throw new Error('Word 文档解析失败');
  }
}

// 转换 Word 为 HTML（保留格式）
async function convertDocxToHtml(buffer: Buffer): Promise<string> {
  try {
    const arrayBuffer = new Uint8Array(buffer).buffer as ArrayBuffer;
    const result = await mammoth.convertToHtml({ arrayBuffer });
    return result.value;
  } catch (error) {
    console.error('DOCX to HTML error:', error);
    throw new Error('Word 文档转换失败');
  }
}

// 解析 Excel/CSV
async function parseExcel(buffer: Buffer): Promise<string> {
  try {
    // 检查文件头是否为 ZIP (xlsx 格式)
    if (buffer[0] === 0x50 && buffer[1] === 0x4B) {
      // xlsx 格式
      const workbook = XLSX.read(buffer, { 
        type: 'buffer',
        cellDates: true,
        cellNF: true,
      });
      const sheets: string[] = [];

      for (const sheetName of workbook.SheetNames) {
        const sheet = workbook.Sheets[sheetName];
        // 使用 sheet_to_json 然后转换为 CSV，这样可以更好地处理中文
        const data = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1, defval: '' });
        
        if (data && data.length > 0) {
          // 转换为 CSV 格式
          const csvData = data.map((row) => 
            row.map((cell: any) => {
              if (cell === null || cell === undefined) return '';
              const cellStr = String(cell);
              // 如果单元格包含逗号、引号或换行，需要用引号包裹
              if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
                return `"${cellStr.replace(/"/g, '""')}"`;
              }
              return cellStr;
            }).join(',')
          ).join('\n');
          
          sheets.push(`【Sheet: ${sheetName}】\n${csvData}`);
        }
      }

      return sheets.join('\n\n');
    } else {
      // 可能是 CSV 格式的文件，使用 XLSX 库解析
      try {
        // 使用 XLSX 库正确解析 CSV
        const workbook = XLSX.read(buffer, { 
          type: 'buffer',
          codepage: 65001, // UTF-8
        });
        
        const sheets: string[] = [];
        for (const sheetName of workbook.SheetNames) {
          const sheet = workbook.Sheets[sheetName];
          const data = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1, defval: '' });
          
          if (data && data.length > 0) {
            // 转换为文本格式
            const textData = data.map((row) => 
              row.map((cell: any) => {
                if (cell === null || cell === undefined) return '';
                return String(cell);
              }).filter(cell => cell !== '').join(' | ')
            ).filter(row => row !== '').join('\n');
            
            sheets.push(textData);
          }
        }
        
        const result = sheets.join('\n\n');
        if (result.trim()) {
          return result;
        }
      } catch (csvError) {
        console.log('[Upload] XLSX CSV parse failed, trying raw text:', csvError);
      }
      
      // 后备：尝试不同的编码方式读取
      // 尝试 GBK 编码（中文 Windows 常用）
      try {
        const iconv = require('iconv-lite');
        const text = iconv.decode(buffer, 'gbk');
        if (text.trim()) {
          return text;
        }
      } catch (e) {
        // 忽略
      }
      
      // 最后尝试 UTF-8
      return buffer.toString('utf-8');
    }
  } catch (error) {
    console.error('Excel parse error:', error);
    throw new Error('Excel 文件解析失败');
  }
}

// 解析纯文本
async function parseTxt(buffer: Buffer): Promise<string> {
  // 检测 UTF-8 BOM
  if (buffer[0] === 0xEF && buffer[1] === 0xBB && buffer[2] === 0xBF) {
    return buffer.toString('utf-8').slice(1);
  }
  // 尝试 UTF-8 解码
  try {
    const str = buffer.toString('utf-8');
    // 检查是否包含乱码特征（出现大量替换字符）
    if ((str.match(/\uFFFD/g) || []).length > str.length * 0.1) {
      // UTF-8 解码失败率太高，使用 latin1 作为后备
      return buffer.toString('latin1');
    }
    return str;
  } catch {
    return buffer.toString('latin1');
  }
}

// 处理单个文件
async function processFile(file: File, defaultCategory: string) {
  // 检查文件类型
  const fileInfo = getFileInfo(file.name, file.type);
  if (!fileInfo) {
    throw new Error(`不支持的文件类型: ${file.name}`);
  }

  // 读取文件内容
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // 解析文件内容
  let content = '';
  let htmlContent = ''; // 用于保留格式显示
  
  switch (fileInfo.parser) {
    case 'pdf':
      content = await parsePdf(buffer);
      break;
    case 'docx':
    case 'doc':
      content = await parseDocx(buffer);
      // Word 文档生成 HTML 版本以保留格式
      htmlContent = await convertDocxToHtml(buffer);
      break;
    case 'xlsx':
    case 'xls':
    case 'csv':
      content = await parseExcel(buffer);
      break;
    case 'txt':
      content = await parseTxt(buffer);
      break;
    default:
      throw new Error(`不支持的文件格式: ${file.name}`);
  }

  // 清理内容（保留换行和空格）
  content = content.replace(/\r\n/g, '\n').trim();

  if (!content.trim()) {
    throw new Error(`文件内容为空: ${file.name}`);
  }

  // 生成文件标题
  const docTitle = file.name.replace(/\.[^/.]+$/, '');

  // 上传文件到对象存储
  const fileKey = await storage.uploadFile({
    fileContent: buffer,
    fileName: `documents/${Date.now()}_${file.name}`,
    contentType: fileInfo.mime,
  });

  // 生成签名 URL（有效期 30 天）
  const fileUrl = await storage.generatePresignedUrl({
    key: fileKey,
    expireTime: 2592000,
  });

  // 保存到数据库
  const { getSupabaseClient } = await import('@/storage/database/supabase-client');
  const supabase = getSupabaseClient();

  // 构建插入数据
  const insertData: any = {
    title: docTitle,
    content: content,
    category: defaultCategory || '文档上传',
    file_url: fileUrl,
    original_filename: file.name,
    file_type: fileInfo.parser,
  };

  // Word 文档额外保存 HTML 格式（保留格式）
  if (htmlContent) {
    insertData.html_content = htmlContent;
  }

  const { data, error } = await supabase
    .from('documents')
    .insert(insertData)
    .select()
    .single();

  if (error) throw new Error(`保存文档失败: ${error.message}`);

  // 如果是 Excel/CSV 文件，自动导入课程数据
  let coursesImported = 0;
  if (['xlsx', 'xls', 'csv'].includes(fileInfo.parser)) {
    try {
      // 解析课程数据并导入
      const importRes = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:5000'}/api/courses/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, filename: file.name }),
      });
      const importData = await importRes.json();
      if (importData.success) {
        coursesImported = importData.data.imported;
      }
    } catch (e) {
      console.log('Auto import courses failed:', e);
    }
  }

  return {
    id: data.id,
    title: docTitle,
    category: defaultCategory || '文档上传',
    file_url: fileUrl,
    original_filename: file.name,
    file_type: fileInfo.parser,
    content_length: content.length,
    courses_imported: coursesImported,
    created_at: data.created_at,
  };
}

// 主上传处理 - 支持多文件
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll('files') as File[];
    const category = formData.get('category') as string;

    if (files.length === 0) {
      return NextResponse.json({ error: '请选择要上传的文件' }, { status: 400 });
    }

    const results = [];
    const errors = [];

    for (const file of files) {
      try {
        const result = await processFile(file, category);
        results.push(result);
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

    let totalCourses = 0;
    for (const result of results) {
      if (result.courses_imported) {
        totalCourses += result.courses_imported;
      }
    }

    let message = `成功上传 ${results.length} 个文件`;
    if (totalCourses > 0) {
      message += `，自动导入 ${totalCourses} 条课程数据`;
    }
    if (errors.length > 0) {
      message += `，${errors.length} 个失败`;
    }

    return NextResponse.json({
      success: true,
      data: results,
      errors: errors.length > 0 ? errors : undefined,
      message,
    });

  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '上传失败' },
      { status: 500 }
    );
  }
}
