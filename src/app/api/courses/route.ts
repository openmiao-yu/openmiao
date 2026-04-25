import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// GET - 获取课程列表
export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const region = searchParams.get('region') || '';
    const courseName = searchParams.get('courseName') || '';
    const instructor = searchParams.get('instructor') || '';
    const startDateFrom = searchParams.get('startDateFrom') || '';
    const startDateTo = searchParams.get('startDateTo') || '';
    const sortBy = searchParams.get('sortBy') || 'start_date';
    const sortOrder = searchParams.get('sortOrder') || 'asc';

    // 构建查询
    let query = supabase
      .from('courses')
      .select('*', { count: 'exact' });

    // 添加搜索条件
    if (region) {
      query = query.ilike('region', `%${region}%`);
    }
    if (courseName) {
      query = query.ilike('course_name', `%${courseName}%`);
    }
    if (instructor) {
      query = query.ilike('instructor', `%${instructor}%`);
    }
    // 日期范围筛选
    if (startDateFrom) {
      query = query.gte('start_date', startDateFrom);
    }
    if (startDateTo) {
      query = query.lte('start_date', startDateTo);
    }

    // 添加排序
    query = query.order(sortBy as any, { ascending: sortOrder === 'asc' });

    // 添加分页
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) {
      console.error('[Courses API] Query error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      data: {
        courses: data || [],
        total: count || 0,
        page,
        pageSize,
        totalPages: Math.ceil((count || 0) / pageSize),
      },
    });
  } catch (error: any) {
    console.error('[Courses API] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST - 创建课程
export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const body = await request.json();
    const {
      course_name,
      course_description,
      region,
      start_date,
      end_date,
      days,
      price,
      price_unit,
      course_url,
      instructor,
      attachment_url,
    } = body;

    // 验证必填字段
    if (!course_name) {
      return NextResponse.json({ success: false, error: '课程名称不能为空' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('courses')
      .insert({
        course_name,
        course_description,
        region,
        start_date,
        end_date,
        days,
        price,
        price_unit: price_unit || '元',
        course_url,
        instructor,
        attachment_url,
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

// PUT - 更新课程
export async function PUT(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: '课程ID不能为空' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('courses')
      .update({ ...updates, updated_at: new Date().toISOString() })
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

// DELETE - 删除课程
export async function DELETE(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: '课程ID不能为空' }, { status: 400 });
    }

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
