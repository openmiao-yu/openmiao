import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 获取当前激活的提示词
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const name = searchParams.get('name'); // 可选：按名称获取特定提示词

    const supabase = getSupabaseClient();

    let data;
    
    if (name) {
      // 按名称获取
      const result = await supabase
        .from('prompt_templates')
        .select('*')
        .eq('name', name)
        .eq('is_active', true)
        .maybeSingle();
      data = result.data;
    } else {
      // 获取任意一个激活的
      const result = await supabase
        .from('prompt_templates')
        .select('*')
        .eq('is_active', true)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      data = result.data;
    }

    // 如果没有激活的提示词，返回默认提示词
    if (!data) {
      return NextResponse.json({
        data: {
          id: 0,
          name: '默认提示词',
          content: getDefaultPrompt(),
        }
      });
    }

    return NextResponse.json({ data });

  } catch (error) {
    console.error('Get active prompt error:', error);
    return NextResponse.json(
      { error: '获取提示词失败' },
      { status: 500 }
    );
  }
}

// 默认提示词
function getDefaultPrompt(): string {
  return `你是一个专业的培训行业客服助手。请根据提供的知识库内容，准确、专业地回答用户的问题。

回答要求：
1. 如果知识库中有相关信息，请基于知识库内容回答
2. 如果知识库中没有相关信息，请诚实告知用户，并建议他们咨询相关专业人士
3. 回答要专业、友好、有耐心
4. 如果需要更多细节，可以请用户补充说明`;
}
