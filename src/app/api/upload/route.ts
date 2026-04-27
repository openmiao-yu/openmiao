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
  // 图片格式
  '.jpg': { mime: 'image/jpeg', parser: 'image' },
  '.jpeg': { mime: 'image/jpeg', parser: 'image' },
  '.png': { mime: 'image/png', parser: 'image' },
  '.gif': { mime: 'image/gif', parser: 'image' },
  '.webp': { mime: 'image/webp', parser: 'image' },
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
              
              // 处理日期对象
              if (cell instanceof Date) {
                const year = cell.getFullYear();
                const month = String(cell.getMonth() + 1).padStart(2, '0');
                const day = String(cell.getDate()).padStart(2, '0');
                return `${year}/${month}/${day}`;
              }
              
              // 处理数字类型日期（Excel 日期序列号）
              if (typeof cell === 'number' && cell > 25569 && cell < 50000) {
                const date = new Date((cell - 25569) * 86400 * 1000);
                const year = date.getUTCFullYear();
                const month = String(date.getUTCMonth() + 1).padStart(2, '0');
                const day = String(date.getUTCDate()).padStart(2, '0');
                return `${year}/${month}/${day}`;
              }
              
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
      // CSV 文件：直接使用文本解析，避免 XLSX 错误解析日期
      try {
        // 尝试 UTF-8 with BOM
        let text = buffer.toString('utf-8');
        // 移除 UTF-8 BOM
        if (text.charCodeAt(0) === 0xFEFF) {
          text = text.slice(1);
        }
        return text;
      } catch (e) {
        // 尝试 GBK 编码
        try {
          const iconv = await import('iconv-lite');
          return iconv.decode(buffer, 'gbk');
        } catch (e2) {
          return buffer.toString('utf-8');
        }
      }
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
async function processFile(file: File, defaultCategory: string, uploadType?: string) {
  // 检查文件类型
  const fileInfo = getFileInfo(file.name, file.type);
  if (!fileInfo) {
    throw new Error(`不支持的文件类型: ${file.name}`);
  }

  // 读取文件内容
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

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

  // 对于图片附件，直接返回上传结果，不需要解析内容
  if (fileInfo.parser === 'image') {
    return {
      id: null,
      title: docTitle,
      category: defaultCategory || '附件',
      file_url: fileUrl,
      original_filename: file.name,
      file_type: 'image',
      content_length: buffer.length,
      is_attachment: true,
    };
  }

  // 解析文件内容（非图片文件）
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

  // 保存到数据库
  const { getSupabaseClient } = await import('@/storage/database/supabase-client');
  const supabase = getSupabaseClient();

  // 判断是否为课程导入
  const isCourseImport = uploadType === 'course' || ['pdf', 'docx', 'doc'].includes(fileInfo.parser);
  
  // 如果是课程导入类型，解析并返回课程数据
  if (isCourseImport && ['pdf', 'docx', 'doc'].includes(fileInfo.parser)) {
    const courseData = parseCourseFromContent(content, docTitle);
    return {
      id: null,
      title: docTitle,
      category: defaultCategory || '课程导入',
      file_url: fileUrl,
      original_filename: file.name,
      file_type: fileInfo.parser,
      content_length: content.length,
      course: courseData,
      is_course_import: true,
    };
  }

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
  let importResult = null;
  if (['xlsx', 'xls', 'csv'].includes(fileInfo.parser)) {
    try {
      console.log('[Upload] Starting course import, content length:', content.length);
      console.log('[Upload] Content preview:', content.substring(0, 200));
      
      // 解析课程数据并导入
      const importRes = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:5000'}/api/courses/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, filename: file.name }),
      });
      importResult = await importRes.json();
      console.log('[Upload] Import result:', JSON.stringify(importResult));
      
      if (importResult.success) {
        coursesImported = importResult.data.imported;
      }
    } catch (e) {
      console.error('[Upload] Auto import courses failed:', e);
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
    import_skipped: importResult?.data?.skipped || 0,
    import_errors: importResult?.data?.errors || [],
    import_message: importResult?.data?.message || '',
    created_at: data.created_at,
  };
}

// 从文档内容中解析课程信息
function parseCourseFromContent(content: string, filename: string) {
  const lines = content.split('\n').map(l => l.trim()).filter(l => l);
  
  // 默认课程名使用文件名
  let courseName = filename;
  let courseCode = `MKT${Date.now().toString().slice(-6)}`;
  let category = '';
  let city = '';
  let price = 0;
  let priceUnit = '元/人';
  let benefits = '';
  let targetAudience = '';
  let outline = '';
  let instructor = '';
  let instructorTitle = '';
  let instructorIntro = '';
  let keywords = '';
  let scheduleInfo = '';
  
  // 提取课程名称（通常在第一行或包含"课程名称"的行）
  for (const line of lines) {
    // 匹配课程名称格式：## 课程名称 或 【课程名称】
    const nameMatch = line.match(/课程名称[：:]\s*(.+)/);
    if (nameMatch) {
      courseName = nameMatch[1].trim();
      continue;
    }
    
    // 匹配课程编号
    const codeMatch = line.match(/课程编号[：:]\s*(MKT\d+|[A-Z]+\d+)/i);
    if (codeMatch) {
      courseCode = codeMatch[1].toUpperCase();
      continue;
    }
    
    // 匹配所属类别
    const catMatch = line.match(/所属类别[：:]\s*(.+)/);
    if (catMatch) {
      category = catMatch[1].trim();
      continue;
    }
    
    // 匹配授课城市
    const cityMatch = line.match(/授课城市[：:]\s*(.+)/);
    if (cityMatch) {
      city = cityMatch[1].trim();
      continue;
    }
    
    // 匹配时间安排
    const scheduleMatch = line.match(/时间安排[：:]\s*(.+)/);
    if (scheduleMatch) {
      scheduleInfo = scheduleMatch[1].trim();
      // 尝试提取价格
      const priceMatch = scheduleInfo.match(/(\d+)元/);
      if (priceMatch) {
        price = parseInt(priceMatch[1]);
      }
      // 尝试提取日期范围
      const dateMatch = scheduleInfo.match(/(\d{4}年\d{1,2}月\d{1,2}日)/g);
      continue;
    }
    
    // 匹配培训收益
    if (line.includes('培训收益') || line.includes('课程收益')) {
      benefits = extractSection(lines, lines.indexOf(line));
      continue;
    }
    
    // 匹配培训对象
    if (line.includes('培训对象') || line.includes('适用对象')) {
      targetAudience = extractSection(lines, lines.indexOf(line));
      continue;
    }
    
    // 匹配课程大纲
    if (line.includes('课程大纲') || line.includes('课程内容')) {
      outline = extractOutline(lines, lines.indexOf(line));
      continue;
    }
    
    // 匹配讲师介绍
    if (line.includes('讲师') && line.length < 50) {
      const idx = lines.indexOf(line);
      instructor = line.replace(/[#*【】]/g, '').trim();
      // 尝试获取讲师详情
      if (lines[idx + 1] && !lines[idx + 1].includes('模块') && !lines[idx + 1].includes('收益')) {
        instructorTitle = lines[idx + 1];
      }
      if (lines[idx + 2]) {
        instructorIntro = [lines[idx + 2], lines[idx + 3], lines[idx + 4]].filter(Boolean).join('\n');
      }
      continue;
    }
    
    // 匹配关键字
    const kwMatch = line.match(/课程关键字[：:]\s*(.+)/);
    if (kwMatch) {
      keywords = kwMatch[1].trim();
      continue;
    }
  }
  
  // 如果没有提取到课程名，使用第一行
  if (courseName === filename && lines.length > 0) {
    courseName = lines[0].replace(/^#+\s*/, '').replace(/【|】/g, '').trim();
  }
  
  // 生成 slug
  const slug = courseName.toLowerCase().replace(/[^\w\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '');
  
  return {
    course_name: courseName,
    course_code: courseCode,
    course_intro: '',
    category,
    city,
    schedule_info: scheduleInfo,
    price,
    price_unit: priceUnit,
    target_audience: targetAudience,
    benefits,
    outline,
    instructor,
    instructor_title: instructorTitle,
    instructor_intro: instructorIntro,
    keywords,
    thumbnail_url: '',
    contact_phone: '400-8228-121',
    contact_email: 'Service@mingketang.com',
    slug,
    is_published: false,
    is_featured: false,
  };
}

// 提取段落内容
function extractSection(lines: string[], startIdx: number): string {
  const sections: string[] = [];
  for (let i = startIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    // 遇到新模块或空行太多则停止
    if (line.match(/^模块[一二三四五六七八九十\d]+/) || 
        line.match(/^第[一二三四五六七八九十\d]+/) ||
        line.match(/^【.+】/) ||
        (line.length < 10 && sections.length > 0)) {
      break;
    }
    // 跳过标题行
    if (line.match(/^.+[：:]$/)) {
      continue;
    }
    sections.push(line);
  }
  return sections.join('\n').trim();
}

// 提取课程大纲
function extractOutline(lines: string[], startIdx: number): string {
  const sections: string[] = [];
  let inModule = false;
  let currentModule = '';
  
  for (let i = startIdx + 1; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // 遇到新的大标题（如讲师介绍、联系方式等）则停止
    if ((line.includes('讲师介绍') || line.includes('讲师简介') || 
         line.includes('联系方式') || line.includes('我要报名') ||
         line.includes('培训收益')) && sections.length > 5) {
      if (!line.includes('课程大纲')) break;
    }
    
    // 匹配模块标题
    const moduleMatch = line.match(/^(模块[一二三四五六七八九十\d]+)[：:.]?\s*(.*)/);
    if (moduleMatch) {
      inModule = true;
      currentModule = moduleMatch[1];
      const moduleContent = moduleMatch[2];
      if (moduleContent) {
        sections.push(`${currentModule}：${moduleContent}`);
      } else {
        sections.push(currentModule);
      }
      continue;
    }
    
    // 匹配子标题（如 1. xxx, a) xxx）
    const subMatch = line.match(/^(\d+[.、]|[a-z][\)\.、])\s*(.+)/);
    if (subMatch && inModule) {
      sections.push(`  ${subMatch[1]} ${subMatch[2]}`);
      continue;
    }
    
    // 普通内容行
    if (line && !line.match(/^[【】\[\]【】]+$/) && line.length > 2) {
      if (inModule) {
        // 在模块中的普通内容
        sections.push(`  ${line}`);
      } else {
        sections.push(line);
        inModule = true;
      }
    }
  }
  
  return sections.join('\n').trim();
}

// 主上传处理 - 支持多文件
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll('files') as File[];
    const category = formData.get('category') as string;
    const type = formData.get('type') as string; // 可选：course 表示课程导入

    if (files.length === 0) {
      return NextResponse.json({ error: '请选择要上传的文件' }, { status: 400 });
    }

    const results = [];
    const errors = [];

    for (const file of files) {
      try {
        const result = await processFile(file, category, type);
        results.push(result);
      } catch (err) {
        errors.push(`${file.name}: ${err instanceof Error ? err.message : '未知错误'}`);
      }
    }

    // 检查是否有课程导入
    const courseImport = results.find((r: any) => r.is_course_import);
    
    if (courseImport?.course) {
      // 返回课程导入结果
      return NextResponse.json({
        success: true,
        course: courseImport.course,
        file_url: courseImport.file_url,
        message: '课程内容解析成功，请完善信息后保存',
      });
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
