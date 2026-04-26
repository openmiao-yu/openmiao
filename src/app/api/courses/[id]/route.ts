import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// GET - 获取单个课程
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = getSupabaseClient();
    
    // 支持 ID 或 slug 查询
    const isNumeric = /^\d+$/.test(id);
    let query = supabase.from('courses').select('*');
    
    if (isNumeric) {
      query = query.eq('id', parseInt(id));
    } else {
      query = query.eq('slug', id);
    }
    
    const { data, error } = await query.maybeSingle();

    if (error) {
      console.error('[Course Detail API] Query error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ success: false, error: '课程不存在' }, { status: 404 });
    }

    // 增加浏览次数
    await supabase
      .from('courses')
      .update({ view_count: (data.view_count || 0) + 1 })
      .eq('id', data.id);

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error('[Course Detail API] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT - 更新课程
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = getSupabaseClient();
    const body = await request.json();
    const { id: bodyId, ...updates } = body;

    if (!bodyId && !id) {
      return NextResponse.json({ success: false, error: '课程ID不能为空' }, { status: 400 });
    }

    const targetId = bodyId || id;

    // 如果更新了课程名称，自动更新 slug（如果没有手动指定）
    if (updates.course_name && !updates.slug) {
      updates.slug = updates.course_name.toLowerCase().replace(/[^\w\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '');
    }

    const { data, error } = await supabase
      .from('courses')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', parseInt(targetId))
      .select()
      .single();

    if (error) {
      console.error('[Course Detail API] Update error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error('[Course Detail API] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE - 删除课程
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = getSupabaseClient();

    const { error } = await supabase
      .from('courses')
      .delete()
      .eq('id', parseInt(id));

    if (error) {
      console.error('[Course Detail API] Delete error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[Course Detail API] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
