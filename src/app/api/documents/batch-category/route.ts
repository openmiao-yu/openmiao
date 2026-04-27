import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// POST - 批量修改分类
export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const body = await request.json();
    const { ids, category } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ success: false, error: '请选择要修改的知识' }, { status: 400 });
    }

    // 批量更新分类
    const { error } = await supabase
      .from('documents')
      .update({ 
        category: category || '',
        updated_at: new Date().toISOString()
      })
      .in('id', ids);

    if (error) {
      console.error('批量修改分类失败:', error);
      return NextResponse.json({ success: false, error: '修改失败' }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      data: { updated: ids.length } 
    });
  } catch (err) {
    console.error('批量修改分类异常:', err);
    return NextResponse.json({ success: false, error: '服务器错误' }, { status: 500 });
  }
}
