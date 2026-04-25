import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const { searchParams } = new URL(request.url);
    const session_id = searchParams.get('session_id');

    if (!session_id) {
      return NextResponse.json({ error: 'session_id 不能为空' }, { status: 400 });
    }

    // 获取会话
    const { data: conversation, error: convError } = await supabase
      .from('conversations')
      .select('*')
      .eq('session_id', session_id)
      .maybeSingle();

    if (convError) throw new Error(`查询会话失败: ${convError.message}`);

    if (!conversation) {
      return NextResponse.json({ data: null });
    }

    // 获取消息列表
    const { data: messages, error: msgError } = await supabase
      .from('messages')
      .select('id, role, content, created_at')
      .eq('conversation_id', conversation.id)
      .order('created_at', { ascending: true });

    if (msgError) throw new Error(`获取消息失败: ${msgError.message}`);

    return NextResponse.json({
      data: {
        ...conversation,
        messages: messages || []
      }
    });

  } catch (error) {
    console.error('Get conversation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '服务器内部错误' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();

    // 获取所有会话
    const { data, error } = await supabase
      .from('conversations')
      .select('id, session_id, title, created_at, updated_at')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw new Error(`获取会话列表失败: ${error.message}`);

    return NextResponse.json({ data: data || [] });

  } catch (error) {
    console.error('List conversations error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '服务器内部错误' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const { searchParams } = new URL(request.url);
    const session_id = searchParams.get('session_id');

    if (!session_id) {
      return NextResponse.json({ error: 'session_id 不能为空' }, { status: 400 });
    }

    // 删除会话（消息会级联删除）
    const { error } = await supabase
      .from('conversations')
      .delete()
      .eq('session_id', session_id);

    if (error) throw new Error(`删除会话失败: ${error.message}`);

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Delete conversation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '服务器内部错误' },
      { status: 500 }
    );
  }
}
