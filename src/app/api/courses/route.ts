import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// GET - 获取课程列表
export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    
    // 原有参数
    const category = searchParams.get('category') || '';
    const city = searchParams.get('city') || '';
    const keyword = searchParams.get('keyword') || '';
    const featured = searchParams.get('featured');
    const published = searchParams.get('published');
    
    // 用户端搜索参数
    const region = searchParams.get('region') || '';
    const courseName = searchParams.get('courseName') || '';
    const instructor = searchParams.get('instructor') || '';
    const startDateFrom = searchParams.get('startDateFrom') || '';
    const startDateTo = searchParams.get('startDateTo') || '';
    const excludePast = searchParams.get('excludePast') === 'true';

    // 构建查询
    let query = supabase
      .from('courses')
      .select('*', { count: 'exact' });

    // 搜索条件 - 原有
    if (keyword) {
      query = query.or(`course_name.ilike.%${keyword}%,course_code.ilike.%${keyword}%,category.ilike.%${keyword}%`);
    }
    if (category) {
      query = query.eq('category', category);
    }
    if (city) {
      query = query.ilike('city', `%${city}%`);
    }
    if (featured === 'true') {
      query = query.eq('is_featured', true);
    }
    if (published === 'true') {
      query = query.eq('is_published', true);
    }
    
    // 搜索条件 - 用户端新增
    if (region) {
      query = query.ilike('region', `%${region}%`);
    }
    if (courseName) {
      query = query.ilike('course_name', `%${courseName}%`);
    }
    if (instructor) {
      query = query.ilike('instructor', `%${instructor}%`);
    }
    if (startDateFrom) {
      query = query.gte('start_date', startDateFrom);
    }
    if (startDateTo) {
      query = query.lte('start_date', startDateTo);
    }
    
    // 过滤已过期的课程（开课日期 >= 今天）
    if (excludePast) {
      const today = new Date().toISOString().split('T')[0];
      query = query.gte('start_date', today);
    }

    // 添加排序 - 按开课日期升序
    query = query.order('start_date', { ascending: true });

    // 添加分页
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) {
      console.error('[Courses API] Query error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    // 如果有课程数据且有 attachment_id，获取对应的文档 URL
    if (data && data.length > 0) {
      const coursesWithAttachment = data.filter(c => c.attachment_id);
      if (coursesWithAttachment.length > 0) {
        const attachmentIds = coursesWithAttachment.map(c => c.attachment_id);
        const { data: docs } = await supabase
          .from('documents')
          .select('id, file_url')
          .in('id', attachmentIds);
        
        const docUrlMap: Record<number, string> = {};
        (docs || []).forEach(doc => {
          if (doc.id && doc.file_url) {
            docUrlMap[doc.id] = doc.file_url;
          }
        });
        
        // 将 file_url 附加到课程数据
        data.forEach(course => {
          if (course.attachment_id) {
            course.attachment_url = docUrlMap[course.attachment_id] || null;
          }
        });
      }
    }

    // 兼容旧格式
    return NextResponse.json({
      success: true,
      data: {
        courses: data || [],
        total: count || 0,
        totalPages: Math.ceil((count || 0) / pageSize),
      },
      pagination: {
        page,
        pageSize,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / pageSize),
      }
    });
  } catch (error: any) {
    console.error('[Courses API] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST - 创建或导入课程
export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const body = await request.json();
    
    const {
      course_name,
      course_code,
      course_description,
      course_intro,
      category,
      city,
      region,
      start_date,
      end_date,
      days,
      price,
      price_unit,
      instructor,
      instructor_title,
      instructor_intro,
      target_audience,
      benefits,
      outline,
      keywords,
      thumbnail_url,
      contact_phone,
      contact_email,
      slug,
      course_url,
      organizer,
      attachment_url,
      is_published,
      is_featured,
    } = body;

    // 验证必填字段
    if (!course_name) {
      return NextResponse.json({ success: false, error: '课程名称不能为空' }, { status: 400 });
    }

    // 生成课程编号
    const finalCourseCode = course_code || `MKT${Date.now().toString().slice(-6)}`;
    
    // 生成 slug
    const finalSlug = slug || course_name.toLowerCase().replace(/[^\w\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '');

    // 如果没有设置价格单位，设置默认值
    const finalPriceUnit = price_unit || '元/人';

    const { data, error } = await supabase
      .from('courses')
      .insert({
        course_name,
        course_code: finalCourseCode,
        course_description,
        course_intro,
        category,
        city,
        region,
        start_date,
        end_date,
        days,
        price,
        price_unit: finalPriceUnit,
        instructor,
        instructor_title,
        instructor_intro,
        target_audience,
        benefits,
        outline,
        keywords,
        thumbnail_url,
        contact_phone,
        contact_email,
        slug: finalSlug,
        course_url,
        organizer,
        attachment_url,
        is_published: is_published || false,
        is_featured: is_featured || false,
        view_count: 0,
      })
      .select()
      .single();
    
    if (error) {
      console.error('[Courses API] Insert error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error('[Courses API] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT 更新课程
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, course_name, region, start_date, end_date, days, price, instructor, course_url, organizer, attachment_url, description, original_filename } = body;
    
    if (!id) {
      return NextResponse.json({ success: false, error: '缺少课程ID' }, { status: 400 });
    }
    
    const supabase = getSupabaseClient();
    
    // 构建更新数据
    const updateData: any = {};
    if (course_name !== undefined) updateData.course_name = course_name;
    if (region !== undefined) updateData.region = region;
    if (start_date !== undefined) updateData.start_date = start_date;
    if (end_date !== undefined) updateData.end_date = end_date;
    if (days !== undefined) updateData.days = days;
    if (price !== undefined) updateData.price = price;
    if (instructor !== undefined) updateData.instructor = instructor;
    if (course_url !== undefined) updateData.course_url = course_url;
    if (organizer !== undefined) updateData.organizer = organizer;
    if (attachment_url !== undefined) updateData.attachment_url = attachment_url;
    if (description !== undefined) updateData.description = description;
    if (original_filename !== undefined) updateData.original_filename = original_filename;
    
    updateData.updated_at = new Date().toISOString();
    
    const { data, error } = await supabase
      .from('courses')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
    
    if (error) {
      console.error('[Courses API] Update error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
    
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error('[Courses API] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE 删除课程
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ success: false, error: '缺少课程ID' }, { status: 400 });
    }
    
    const supabase = getSupabaseClient();
    
    const { error } = await supabase
      .from('courses')
      .delete()
      .eq('id', id);
    
    if (error) {
      console.error('[Courses API] Delete error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
    
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[Courses API] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
