import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// PUT - 批量修改课程链接
export async function PUT(request: NextRequest) {
  try {
    const { ids, course_url } = await request.json();
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: '请选择要修改的课程' },
        { status: 400 }
      );
    }
    
    if (!course_url) {
      return NextResponse.json(
        { error: '课程链接不能为空' },
        { status: 400 }
      );
    }
    
    // 连接数据库
    const supabase = getSupabaseClient();
    
    // 批量更新课程链接
    const { data, error } = await supabase
      .from('courses')
      .update({ 
        course_url,
        updated_at: new Date().toISOString()
      })
      .in('id', ids)
      .select('id');
    
    if (error) {
      console.error('批量更新课程链接失败:', error);
      return NextResponse.json(
        { error: '批量更新失败' },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: { updated: data?.length || 0 }
    });
  } catch (error) {
    console.error('批量更新课程链接失败:', error);
    return NextResponse.json(
      { error: '服务器错误' },
      { status: 500 }
    );
  }
}
