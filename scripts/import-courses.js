// 课程数据解析工具
// 用于将 documents 表中的课程内容解析并导入到 courses 表

import 'dotenv/config';
const { createClient } = require('@supabase/supabase-js');

// Supabase 客户端
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://your-project.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// 解析日期
function parseDate(dateStr, month) {
  if (!dateStr) return null;
  
  try {
    // 处理格式如 "05/16（周六）" 或 "13日-14日" 或 "12月" 等
    let dayMatch = dateStr.match(/(\d{1,2})[日号]/);
    if (dayMatch) {
      const day = parseInt(dayMatch[1]);
      const year = 2026;
      // 根据月份推断日期
      let monthNum = parseInt(month) || new Date().getMonth() + 1;
      if (month.includes('.')) {
        monthNum = parseInt(month.split('.')[0]);
      }
      return `${year}-${String(monthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  } catch (e) {
    console.log('Date parse error:', dateStr, e.message);
  }
  return null;
}

// 解析价格
function parsePrice(priceStr) {
  if (!priceStr) return null;
  const match = priceStr.match(/(\d+)/);
  return match ? parseInt(match[1]) : null;
}

// 解析天数
function parseDays(daysStr) {
  if (!daysStr) return null;
  const match = daysStr.match(/(\d+)/);
  return match ? parseInt(match[1]) : null;
}

// 清理课程名称
function cleanCourseName(name) {
  if (!name) return '';
  return name.replace(/^《|》$/g, '').trim();
}

// 解析单行课程数据
function parseCourseLine(line) {
  if (!line || line.trim() === '') return null;
  
  // 跳过表头和空行
  if (line.includes('课程名称') || line.includes('讲师') || line.trim() === '') {
    return null;
  }
  
  // 使用逗号分割，但课程名称中可能有书名号，需要特殊处理
  const parts = line.split(',');
  
  if (parts.length < 5) return null;
  
  const courseName = cleanCourseName(parts[0]);
  if (!courseName) return null;
  
  return {
    course_name: courseName,
    region: parts[1]?.trim() || '',
    month: parts[2]?.trim() || '',
    date_str: parts[3]?.trim() || '',
    days_str: parts[4]?.trim() || '',
    price_str: parts[5]?.trim() || '',
    instructor: parts[6]?.trim() || '',
  };
}

// 主函数
async function importCourses() {
  console.log('开始导入课程数据...');
  
  // 获取所有文档
  const { data: docs, error: docsError } = await supabase
    .from('documents')
    .select('id, title, content')
    .eq('category', '培训');
  
  if (docsError) {
    console.error('获取文档失败:', docsError);
    return;
  }
  
  console.log(`找到 ${docs.length} 个文档`);
  
  let totalImported = 0;
  let totalSkipped = 0;
  
  for (const doc of docs) {
    // 解析内容，提取课程数据
    const lines = doc.content.split('\n');
    
    let inCourseSection = false;
    let month = '';
    
    for (const line of lines) {
      const trimmed = line.trim();
      
      // 跳过标题行
      if (trimmed.includes('【Sheet:') || trimmed.includes('课程名称,')) {
        inCourseSection = true;
        continue;
      }
      
      if (!inCourseSection) continue;
      
      const parsed = parseCourseLine(trimmed);
      if (!parsed) {
        // 检查是否是月份标记
        const monthMatch = trimmed.match(/^(\d+)\.$/);
        if (monthMatch) {
          month = monthMatch[1];
        }
        continue;
      }
      
      const startDate = parseDate(parsed.date_str, parsed.month || month);
      const endDate = startDate; // 单日课程默认相同
      
      // 检查是否已存在
      const { data: existing } = await supabase
        .from('courses')
        .select('id')
        .eq('course_name', parsed.course_name)
        .eq('start_date', startDate)
        .single();
      
      if (existing) {
        totalSkipped++;
        continue;
      }
      
      // 插入课程数据
      const { error: insertError } = await supabase
        .from('courses')
        .insert({
          course_name: parsed.course_name,
          region: parsed.region,
          start_date: startDate,
          end_date: endDate,
          days: parseDays(parsed.days_str),
          price: parsePrice(parsed.price_str),
          price_unit: '元',
          instructor: parsed.instructor,
          original_filename: doc.title,
        });
      
      if (insertError) {
        console.log('插入失败:', parsed.course_name, insertError.message);
      } else {
        totalImported++;
      }
    }
  }
  
  console.log(`\n导入完成！`);
  console.log(`新增导入: ${totalImported} 条`);
  console.log(`跳过重复: ${totalSkipped} 条`);
}

// 运行
importCourses().catch(console.error);
