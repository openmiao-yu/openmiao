import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// POST - 批量删除文档
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ids } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: '请选择要删除的文档' }, { status: 400 });
    }

    const supabase = getSupabaseClient();
    
    // 批量删除
    const { error, count } = await supabase
      .from('documents')
      .delete()
      .in('id', ids);

    if (error) {
      console.error('[Documents Batch Delete] Error:', error);
      return NextResponse.json({ error: `删除失败: ${error.message}` }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      data: {
        deleted: ids.length,
        message: `成功删除 ${ids.length} 篇文档`
      }
    });
  } catch (error) {
    console.error('[Documents Batch Delete] Error:', error);
    return NextResponse.json({ error: '批量删除失败' }, { status: 500 });
  }
}
