import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 获取 Token 使用统计
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '7', 10); // 默认7天

    const supabase = getSupabaseClient();

    // 获取指定天数的统计数据
    const { data, error } = await supabase
      .from('token_usage')
      .select('*')
      .order('date', { ascending: false })
      .limit(days);

    if (error) throw new Error(`查询失败: ${error.message}`);

    // 计算总计
    const totals = (data || []).reduce((acc, day) => ({
      conversations: acc.conversations + day.conversations,
      user_messages: acc.user_messages + day.user_messages,
      assistant_messages: acc.assistant_messages + day.assistant_messages,
      input_tokens: acc.input_tokens + day.input_tokens,
      output_tokens: acc.output_tokens + day.output_tokens,
      total_tokens: acc.total_tokens + day.total_tokens,
    }), {
      conversations: 0,
      user_messages: 0,
      assistant_messages: 0,
      input_tokens: 0,
      output_tokens: 0,
      total_tokens: 0,
    });

    // 获取今日统计
    const today = new Date().toISOString().split('T')[0];
    const todayData = (data || []).find(d => d.date === today);

    return NextResponse.json({
      data: {
        daily: data || [],
        totals,
        today: todayData || {
          date: today,
          conversations: 0,
          user_messages: 0,
          assistant_messages: 0,
          input_tokens: 0,
          output_tokens: 0,
          total_tokens: 0,
        },
      }
    });

  } catch (error) {
    console.error('Get stats error:', error);
    return NextResponse.json(
      { error: '获取统计数据失败' },
      { status: 500 }
    );
  }
}

// 记录 Token 使用（内部调用）
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { input_tokens = 0, output_tokens = 0, is_new_conversation = false } = body;

    const supabase = getSupabaseClient();
    const today = new Date().toISOString().split('T')[0];

    // 检查今日记录是否存在
    const { data: existing } = await supabase
      .from('token_usage')
      .select('*')
      .eq('date', today)
      .maybeSingle();

    const total_tokens = input_tokens + output_tokens;

    if (existing) {
      // 更新现有记录
      await supabase
        .from('token_usage')
        .update({
          conversations: existing.conversations + (is_new_conversation ? 1 : 0),
          user_messages: existing.user_messages + 1,
          assistant_messages: existing.assistant_messages + 1,
          input_tokens: existing.input_tokens + input_tokens,
          output_tokens: existing.output_tokens + output_tokens,
          total_tokens: existing.total_tokens + total_tokens,
        })
        .eq('id', existing.id);
    } else {
      // 创建新记录
      await supabase
        .from('token_usage')
        .insert({
          date: today,
          conversations: 1,
          user_messages: 1,
          assistant_messages: 1,
          input_tokens,
          output_tokens,
          total_tokens,
        });
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Record usage error:', error);
    return NextResponse.json(
      { error: '记录使用量失败' },
      { status: 500 }
    );
  }
}
