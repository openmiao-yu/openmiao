// 课程导入脚本 - 直接解析文档内容并导入到 courses 表
import 'dotenv/config';
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// 解析日期
function parseDate(dateStr, month) {
  if (!dateStr) return null;
  try {
    const year = 2026;
    // 匹配 05/16、13日-14日、15日 等格式
    const dayMatch = dateStr.match(/(\d{1,2})[日号]/);
    if (dayMatch) {
      const day = parseInt(dayMatch[1]);
      let monthNum = 1;
      if (month) {
        const m = month.match(/(\d+)/);
        if (m) monthNum = parseInt(m[1]);
      }
      return `${year}-${String(monthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  } catch (e) {}
  return null;
}

// 解析价格
function parsePrice(priceStr) {
  if (!priceStr) return null;
  const match = String(priceStr).match(/(\d+)/);
  return match ? parseInt(match[1]) : null;
}

// 解析天数
function parseDays(daysStr) {
  if (!daysStr) return null;
  const match = String(daysStr).match(/(\d+)/);
  return match ? parseInt(match[1]) : null;
}

// 清理课程名称
function cleanCourseName(name) {
  if (!name) return '';
  return String(name).replace(/^《|》$/g, '').trim();
}

// 解析单行课程数据
function parseCourseLine(line) {
  if (!line || line.trim() === '') return null;
  const trimmed = line.trim();
  
  // 跳过标题行
  if (trimmed.includes('【Sheet:') || trimmed.includes('课程名称,')) {
    return null;
  }
  
  // 解析 CSV（考虑引号内的逗号）
  const parts = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      parts.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  parts.push(current.trim());
  
  if (parts.length < 5) return null;
  
  const courseName = cleanCourseName(parts[0]);
  if (!courseName) return null;
  
  return {
    course_name: courseName,
    region: parts[1] || '',
    date_str: parts[3] || '',
    days_str: parts[4] || '',
    price_str: parts[5] || '',
    instructor: parts[6] || '',
  };
}

// 主函数
async function importCourses() {
  console.log('开始导入课程数据...\n');
  
  // 获取所有培训文档
  const { data: docs, error } = await supabase
    .from('documents')
    .select('id, title, content')
    .eq('category', '培训');
  
  if (error) {
    console.error('获取文档失败:', error);
    return;
  }
  
  console.log(`找到 ${docs.length} 个培训文档`);
  
  let totalImported = 0;
  let totalSkipped = 0;
  let totalErrors = 0;
  
  for (const doc of docs) {
    console.log(`\n处理文档: ${doc.title}`);
    const lines = doc.content.split('\n');
    let currentMonth = '';
    let docImported = 0;
    
    for (const line of lines) {
      const trimmed = line.trim();
      
      // 跳过标题行
      if (trimmed.includes('【Sheet:') || trimmed.includes('课程名称,')) {
        continue;
      }
      
      // 检查月份标记
      const monthMatch = trimmed.match(/^(\d+)\.$/);
      if (monthMatch) {
        currentMonth = monthMatch[1];
        continue;
      }
      
      const parsed = parseCourseLine(trimmed);
      if (!parsed) continue;
      
      const startDate = parseDate(parsed.date_str, currentMonth);
      
      // 检查是否已存在
      let existing = null;
      try {
        const result = await supabase
          .from('courses')
          .select('id')
          .eq('course_name', parsed.course_name)
          .eq('start_date', startDate)
          .single();
        existing = result.data;
      } catch (e) {}
      
      if (existing) {
        totalSkipped++;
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
          original_filename: doc.title,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      
      if (insertError) {
        console.log(`  导入失败: ${parsed.course_name.substring(0, 20)}...`);
        totalErrors++;
      } else {
        totalImported++;
        docImported++;
      }
    }
    
    console.log(`  导入 ${docImported} 门课程`);
  }
  
  console.log('\n========== 导入完成 ==========');
  console.log(`新增导入: ${totalImported} 条`);
  console.log(`跳过重复: ${totalSkipped} 条`);
  console.log(`导入失败: ${totalErrors} 条`);
  console.log('================================');
}

importCourses().catch(console.error);
