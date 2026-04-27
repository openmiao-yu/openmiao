import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 清理课程名称
function cleanCourseName(name: string) {
  if (!name) return '';
  return name.replace(/^《|》$/g, '').trim();
}

// 解析日期 - 支持多种格式
function parseDate(dateStr: string, month?: string): { startDate: string | null; endDate: string | null } {
  if (!dateStr) return { startDate: null, endDate: null };
  
  try {
    const year = 2026;
    let monthNum = new Date().getMonth() + 1; // 默认当前月份
    
    if (month) {
      const monthMatch = month.match(/(\d+)/);
      if (monthMatch) {
        monthNum = parseInt(monthMatch[1]);
      }
    }
    
    // 预处理：移除括号内容，统一破折号（处理 En Dash, Em Dash 等）
    const cleanDateStr = dateStr
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/[–—―]/g, '-')  // 统一破折号为 ASCII "-"
      .trim();
    
    // 格式0: "05/16-06/18" 或 "05/16~06/18" (斜杠分隔的日期范围)
    const fullRangeMatch = cleanDateStr.match(/(\d{1,2})\/(\d{1,2})\s*[-~至]\s*(\d{1,2})\/(\d{1,2})/);
    if (fullRangeMatch) {
      const startM = parseInt(fullRangeMatch[1]);
      const startD = parseInt(fullRangeMatch[2]);
      const endM = parseInt(fullRangeMatch[3]);
      const endD = parseInt(fullRangeMatch[4]);
      const startDate = `${year}-${String(startM).padStart(2, '0')}-${String(startD).padStart(2, '0')}`;
      const endDate = `${year}-${String(endM).padStart(2, '0')}-${String(endD).padStart(2, '0')}`;
      return { startDate, endDate };
    }
    
    // 格式1: "05/16" 或 "12/19" (斜杠分隔)
    const slashMatch = cleanDateStr.match(/(\d{1,2})\/(\d{1,2})/);
    if (slashMatch) {
      const m = parseInt(slashMatch[1]);
      const d = parseInt(slashMatch[2]);
      const startDate = `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      return { startDate, endDate: startDate }; // 初始为同一天，后续根据天数调整
    }
    
    // 格式2: "13日-14日" 或 "14日-15日" 或 "14日-16日" (日期范围)
    const rangeMatch = cleanDateStr.match(/(\d{1,2})日?\s*[-~至]\s*(\d{1,2})日?/);
    if (rangeMatch) {
      const startDay = parseInt(rangeMatch[1]);
      const endDay = parseInt(rangeMatch[2]);
      return {
        startDate: `${year}-${String(monthNum).padStart(2, '0')}-${String(startDay).padStart(2, '0')}`,
        endDate: `${year}-${String(monthNum).padStart(2, '0')}-${String(endDay).padStart(2, '0')}`,
      };
    }
    
    // 格式3: "14日" 或 "15日" (单日)
    const singleMatch = cleanDateStr.match(/(\d{1,2})日?$/);
    if (singleMatch) {
      const day = parseInt(singleMatch[1]);
      const startDate = `${year}-${String(monthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { startDate, endDate: startDate };
    }
    
  } catch (e) {
    console.log('Date parse error:', dateStr);
  }
  return { startDate: null, endDate: null };
}

// 根据开始日期和天数计算结束日期
function calculateEndDateByDays(startDate: string | null, days: number | null): string | null {
  if (!startDate || !days || days <= 1) return startDate;
  
  try {
    const date = new Date(startDate);
    date.setDate(date.getDate() + days - 1);
    return date.toISOString().split('T')[0];
  } catch (e) {
    return startDate;
  }
}

// 解析价格
function parsePrice(priceStr: string): number | null {
  if (!priceStr) return null;
  // 匹配数字
  const match = priceStr.match(/(\d+)/);
  return match ? parseInt(match[1]) : null;
}

// 解析天数
function parseDays(daysStr: string): number | null {
  if (!daysStr) return null;
  // 匹配数字
  const match = daysStr.match(/(\d+)/);
  return match ? parseInt(match[1]) : null;
}

// 从课程名称中提取日期
function extractDateFromCourseName(courseName: string, fallbackMonth?: string): { startDate: string | null; endDate: string | null } {
  let startDate: string | null = null;
  let endDate: string | null = null;
  
  // 尝试多种日期格式
  // 格式: YYYY/M/D 或 YYYY/M/DD
  const slashMatch = courseName.match(/\((\d{4})\/(\d{1,2})\/(\d{1,2})\)/);
  if (slashMatch) {
    const year = slashMatch[1];
    const month = slashMatch[2].padStart(2, '0');
    const day = slashMatch[3].padStart(2, '0');
    startDate = `${year}-${month}-${day}`;
    endDate = startDate;
    return { startDate, endDate };
  }
  
  // 格式: YYYY-M-D 或 YYYY-MM-DD
  const dashMatch = courseName.match(/\((\d{4})-(\d{1,2})-(\d{1,2})\)/);
  if (dashMatch) {
    const year = dashMatch[1];
    const month = dashMatch[2].padStart(2, '0');
    const day = dashMatch[3].padStart(2, '0');
    startDate = `${year}-${month}-${day}`;
    endDate = startDate;
    return { startDate, endDate };
  }
  
  // 格式: YYYY年M月D日
  const chineseMatch = courseName.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if (chineseMatch) {
    const year = chineseMatch[1];
    const month = chineseMatch[2].padStart(2, '0');
    const day = chineseMatch[3].padStart(2, '0');
    startDate = `${year}-${month}-${day}`;
    endDate = startDate;
    return { startDate, endDate };
  }
  
  // 如果没找到日期但有月份，使用月份作为开始日期
  if (fallbackMonth) {
    startDate = `${new Date().getFullYear()}-${String(fallbackMonth).padStart(2, '0')}-01`;
    endDate = startDate;
  }
  
  return { startDate, endDate };
}

// 解析单行课程数据 - 支持新格式（开始日期、结束日期）和旧格式（开课月份、开课日期）
function parseCourseLine(line: string, month: string): any | null {
  if (!line || line.trim() === '') return null;
  
  // 跳过表头行（检查是否以"课程名称"开头）
  if (line.startsWith('课程名称,') || line.trim() === '') {
    return null;
  }
  
  // 使用逗号分割
  const parts = line.split(',');
  
  // 支持2列格式：课程名称,日期（如用户上传的简化格式）
  // 只有当只有2列时才使用这个格式
  if (parts.length >= 2 && parts.length <= 3) {
    const courseName = cleanCourseName(parts[0]);
    const dateCol = parts[1]?.trim() || '';
    
    if (!courseName) return null;
    
    // 尝试解析日期格式：Sat Nov 21 2026 00:00:00 GMT+0000 (Coordinated Universal Time)
    let startDate: string | null = null;
    let endDate: string | null = null;
    
    // 格式：完整的英文日期格式
    const fullDateMatch = dateCol.match(/(\w+)\s+(\w+)\s+(\d+)\s+(\d{4})/);
    if (fullDateMatch) {
      const day = fullDateMatch[3];
      const monthName = fullDateMatch[2];
      const year = fullDateMatch[4];
      const monthMap: Record<string, string> = {
        'Jan': '01', 'Feb': '02', 'Mar': '03', 'Apr': '04',
        'May': '05', 'Jun': '06', 'Jul': '07', 'Aug': '08',
        'Sep': '09', 'Oct': '10', 'Nov': '11', 'Dec': '12'
      };
      const monthNum = monthMap[monthName] || '01';
      startDate = `${year}-${monthNum}-${day.padStart(2, '0')}`;
      endDate = startDate;
    }
    
    // 如果仍然没有日期，尝试从课程名称提取
    if (!startDate) {
      const extracted = extractDateFromCourseName(courseName, month);
      startDate = extracted.startDate;
      endDate = extracted.endDate;
    }
    
    return {
      course_name: courseName,
      region: '',
      date_str: dateCol,
      days_str: '',
      days: null,
      price_str: '',
      instructor: '',
      organizer: '',
      course_url: '',
      attachment_url: '',
      month: month,
      startDate: startDate,
      endDate: endDate,
    };
  }
  
  // 原有逻辑：5列及以上格式
  if (parts.length < 5) return null;
  
  const courseName = cleanCourseName(parts[0]);
  if (!courseName) return null;
  
  const daysStr = parts[4]?.trim() || '';
  const days = parseDays(daysStr);
  
  // 检测日期格式
  let startDate: string | null = null;
  let endDate: string | null = null;
  
  // 新格式：课程名称,地区,开始日期,结束日期,...
  const startDateCol = parts[2]?.trim() || '';
  const endDateCol = parts[3]?.trim() || '';
  const dateCol = parts[3]?.trim() || ''; // 兼容旧格式
  
  // 格式1: 明确的 YYYY-MM-DD 日期格式（新模板）
  const startDateMatch = startDateCol.match(/(\d{4}-\d{2}-\d{2})/);
  if (startDateMatch) {
    startDate = startDateMatch[1];
  }
  
  const endDateMatch = endDateCol.match(/(\d{4}-\d{2}-\d{2})/);
  if (endDateMatch) {
    endDate = endDateMatch[1];
  }
  
  // 格式1b: YYYY/MM/DD 日期格式（用户模板格式）
  if (!startDate) {
    const startSlashMatch = startDateCol.match(/(\d{4})\/(\d{1,2})\/(\d{1,2})/);
    if (startSlashMatch) {
      const year = startSlashMatch[1];
      const month = startSlashMatch[2].padStart(2, '0');
      const day = startSlashMatch[3].padStart(2, '0');
      startDate = `${year}-${month}-${day}`;
    }
  }
  
  if (!endDate) {
    const endSlashMatch = endDateCol.match(/(\d{4})\/(\d{1,2})\/(\d{1,2})/);
    if (endSlashMatch) {
      const year = endSlashMatch[1];
      const month = endSlashMatch[2].padStart(2, '0');
      const day = endSlashMatch[3].padStart(2, '0');
      endDate = `${year}-${month}-${day}`;
    }
  }
  
  // 格式2: 日期范围格式（如 "11日-12日" 或 "03日-04日"），需要结合月份（旧模板）
  const rangeMatch = dateCol.match(/(\d{1,2})日?\s*[-–—]\s*(\d{1,2})日?/);
  if (rangeMatch && !startDate) {
    const year = 2026;
    let monthNum = month ? parseInt(month) : 6;
    
    // 解析开始日期
    const startDay = parseInt(rangeMatch[1]);
    startDate = `${year}-${String(monthNum).padStart(2, '0')}-${String(startDay).padStart(2, '0')}`;
    
    // 解析结束日期
    const endDay = parseInt(rangeMatch[2]);
    endDate = `${year}-${String(monthNum).padStart(2, '0')}-${String(endDay).padStart(2, '0')}`;
  }
  
  // 格式3: 单日格式（如 "05日"）
  const singleDayMatch = dateCol.match(/^(\d{1,2})日?$/);
  if (singleDayMatch && !startDate) {
    const year = 2026;
    let monthNum = month ? parseInt(month) : 6;
    const day = parseInt(singleDayMatch[1]);
    startDate = `${year}-${String(monthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    endDate = startDate; // 单日课程，开始和结束日期相同
  }
  
  // 如果日期列看起来像课程名称（包含汉字或太长），从课程名称中提取日期
  if (!startDate && startDateCol && (startDateCol.length > 20 || /[\u4e00-\u9fa5]/.test(startDateCol))) {
    const extracted = extractDateFromCourseName(courseName, month);
    startDate = extracted.startDate;
    endDate = extracted.endDate;
  }
  
  // 如果仍然没有开始日期，尝试从课程名称提取
  if (!startDate) {
    const extracted = extractDateFromCourseName(courseName, month);
    startDate = extracted.startDate;
    endDate = extracted.endDate;
  }
  
  // 如果没有结束日期但有天数，根据天数计算（仅旧格式需要）
  if (!endDate && days && days > 1 && startDate) {
    endDate = calculateEndDateByDays(startDate, days);
  }
  
  // 如果仍未获取到结束日期，使用开始日期
  if (!endDate && startDate) {
    endDate = startDate;
  }
  
  return {
    course_name: courseName,
    region: parts[1]?.trim() || '',
    date_str: parts[3]?.trim() || '',
    days_str: daysStr,
    days: days,
    price_str: parts[5]?.trim() || '',
    instructor: parts[6]?.trim() || '',
    organizer: parts[7]?.trim() || '',
    course_url: parts[8]?.trim() || '',
    attachment_url: parts[9]?.trim() || '',
    month: month,
    startDate: startDate,
    endDate: endDate,
  };
}

// POST - 导入课程数据
export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const body = await request.json();
    const { content, filename } = body;

    if (!content) {
      return NextResponse.json({ success: false, error: '请提供课程内容' }, { status: 400 });
    }

    const lines = content.split('\n');
    let imported = 0;
    let skipped = 0;
    let errors: string[] = [];
    let currentMonth = '';
    
    console.log('[Course Import] Total lines:', lines.length);

    // 生成课程代码（用于分组同一课程的不同期）
    function generateCourseCode(courseName: string, instructor: string, organizer: string): string {
      const parts = [
        courseName.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '').toLowerCase(),
        instructor?.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '').toLowerCase() || '',
        organizer?.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '').toLowerCase() || '',
      ].filter(Boolean);
      const str = parts.join('_');
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
      }
      return Math.abs(hash).toString(16).padStart(8, '0');
    }

    // 收集所有课程数据
    interface CourseData {
      parsed: {
        course_name: string;
        region: string | null;
        startDate: string | null;
        endDate: string | null;
        days: number | null;
        price_str: string;
        instructor: string | null;
        organizer: string | null;
        course_url: string | null;
        attachment_url: string | null;
      } | null;
      courseCode: string;
      hasAttachment: boolean;
    }
    const courseDataList: CourseData[] = [];
    
    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed) continue;
      if (trimmed.includes('【Sheet:') || trimmed.startsWith('课程名称,')) continue;
      
      // 月份行
      const monthLineMatch = trimmed.match(/^(\d+)\.?,?\s*$/);
      if (monthLineMatch && !trimmed.includes(',')) {
        currentMonth = monthLineMatch[1];
        continue;
      }
      
      const parsed = parseCourseLine(trimmed, currentMonth);
      if (!parsed) continue;
      if (!parsed.startDate) {
        parsed.startDate = new Date().toISOString().split('T')[0];
        parsed.endDate = parsed.startDate;
      }
      
      const courseCode = generateCourseCode(parsed.course_name, parsed.instructor || '', parsed.organizer || '');
      courseDataList.push({
        parsed,
        courseCode,
        hasAttachment: !!parsed.attachment_url,
      });
    }

    // 获取已存在的附件信息
    const courseCodes = [...new Set(courseDataList.map(c => c.courseCode))];
    const { data: existingCourses } = await supabase
      .from('courses')
      .select('id, course_code, attachment_id, attachment_url')
      .in('course_code', courseCodes)
      .not('attachment_url', 'is', null);

    const attachmentMap = new Map<string, { attachment_id: number | null; attachment_url: string | null }>();
    if (existingCourses) {
      for (const course of existingCourses) {
        if (course.attachment_url && !attachmentMap.has(course.course_code)) {
          attachmentMap.set(course.course_code, {
            attachment_id: course.attachment_id,
            attachment_url: course.attachment_url,
          });
        }
      }
    }

    // 记录本次导入中第一个有附件的课程
    for (const item of courseDataList) {
      if (item.hasAttachment && !attachmentMap.has(item.courseCode)) {
        attachmentMap.set(item.courseCode, { attachment_id: null, attachment_url: item.parsed?.attachment_url || null });
      }
    }

    // 插入课程
    for (const item of courseDataList) {
      const parsed = item.parsed;
      if (!parsed) continue;

      // 检查是否已存在
      const { data: existing } = await supabase
        .from('courses')
        .select('id')
        .eq('course_name', parsed.course_name)
        .eq('start_date', parsed.startDate)
        .eq('region', parsed.region)
        .single();

      if (existing) {
        skipped++;
        continue;
      }

      // 获取附件信息（共享）
      const sharedAttachment = attachmentMap.get(item.courseCode);
      const attachment_url = parsed.attachment_url || sharedAttachment?.attachment_url || null;
      const attachment_id = sharedAttachment?.attachment_id || null;
      const original_filename = parsed.attachment_url ? (filename || '') : (sharedAttachment?.attachment_url ? '（共享附件）' : '');

      const { error: insertError } = await supabase
        .from('courses')
        .insert({
          course_name: parsed.course_name,
          region: parsed.region,
          start_date: parsed.startDate,
          end_date: parsed.endDate,
          days: parsed.days,
          price: parsePrice(parsed.price_str),
          price_unit: '元',
          instructor: parsed.instructor,
          organizer: parsed.organizer || null,
          course_url: parsed.course_url || null,
          attachment_url,
          original_filename,
          course_code: item.courseCode,
          attachment_id,
        });

      if (insertError) {
        console.error('[Course Import] Insert error:', insertError);
        errors.push(`导入失败: ${parsed.course_name} - ${insertError.message}`);
      } else {
        imported++;
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        imported,
        skipped,
        errors: errors.length > 0 ? errors : undefined,
        message: `成功导入 ${imported} 条课程数据${skipped > 0 ? `，跳过 ${skipped} 条重复数据` : ''}`,
      },
    });
  } catch (error: any) {
    console.error('[Import Courses API] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
