import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 清理课程名称
function cleanCourseName(name: string) {
  if (!name) return '';
  return name.replace(/^《|》$/g, '').trim();
}

// 解析日期
function parseDate(dateStr: string, month?: string): string | null {
  if (!dateStr) return null;
  
  try {
    const year = 2026;
    // 匹配如 "05/16", "13日", "15日-16日" 等格式
    const dayMatch = dateStr.match(/(\d{1,2})[日号]/);
    if (dayMatch) {
      const day = parseInt(dayMatch[1]);
      let monthNum = new Date().getMonth() + 1;
      
      if (month) {
        const monthMatch = month.match(/(\d+)/);
        if (monthMatch) {
          monthNum = parseInt(monthMatch[1]);
        }
      }
      
      return `${year}-${String(monthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  } catch (e) {
    console.log('Date parse error:', dateStr);
  }
  return null;
}

// 解析价格
function parsePrice(priceStr: string): number | null {
  if (!priceStr) return null;
  const match = priceStr.match(/(\d+)/);
  return match ? parseInt(match[1]) : null;
}

// 解析天数
function parseDays(daysStr: string): number | null {
  if (!daysStr) return null;
  const match = daysStr.match(/(\d+)/);
  return match ? parseInt(match[1]) : null;
}

// 解析单行课程数据
function parseCourseLine(line: string, month: string): any | null {
  if (!line || line.trim() === '') return null;
  
  // 跳过表头和空行
  if (line.includes('课程名称') || line.includes('讲师') || line.trim() === '') {
    return null;
  }
  
  // 使用逗号分割
  const parts = line.split(',');
  
  if (parts.length < 5) return null;
  
  const courseName = cleanCourseName(parts[0]);
  if (!courseName) return null;
  
  return {
    course_name: courseName,
    region: parts[1]?.trim() || '',
    date_str: parts[3]?.trim() || '',
    days_str: parts[4]?.trim() || '',
    price_str: parts[5]?.trim() || '',
    instructor: parts[6]?.trim() || '',
    month: month,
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
    let currentMonth = '';

    for (const line of lines) {
      const trimmed = line.trim();
      
      // 跳过标题行
      if (trimmed.includes('【Sheet:') || trimmed.includes('课程名称,')) {
        continue;
      }
      
      // 检查是否是月份标记，如 "5." 或 "11."
      const monthMatch = trimmed.match(/^(\d+)\.$/);
      if (monthMatch) {
        currentMonth = monthMatch[1];
        continue;
      }

      const parsed = parseCourseLine(trimmed, currentMonth);
      if (!parsed) continue;

      const startDate = parseDate(parsed.date_str, parsed.month);

      // 检查是否已存在
      const { data: existing } = await supabase
        .from('courses')
        .select('id')
        .eq('course_name', parsed.course_name)
        .eq('start_date', startDate)
        .single();

      if (existing) {
        skipped++;
        continue;
      }

      // 插入课程
      const { error: insertError } = await supabase
        .from('courses')
        .insert({
          course_name: parsed.course_name,
          region: parsed.region,
          start_date: startDate,
          end_date: startDate,
          days: parseDays(parsed.days_str),
          price: parsePrice(parsed.price_str),
          price_unit: '元',
          instructor: parsed.instructor,
          original_filename: filename || '',
        });

      if (insertError) {
        console.log('Insert error:', parsed.course_name, insertError.message);
      } else {
        imported++;
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        imported,
        skipped,
        message: `成功导入 ${imported} 条课程数据${skipped > 0 ? `，跳过 ${skipped} 条重复数据` : ''}`,
      },
    });
  } catch (error: any) {
    console.error('[Import Courses API] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
