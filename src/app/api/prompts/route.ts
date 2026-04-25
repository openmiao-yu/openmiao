import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 获取提示词列表
export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('prompt_templates')
      .select(`
        *,
        creator:created_by(id, nickname)
      `)
      .order('created_at', { ascending: false });

    if (error) throw new Error(`查询失败: ${error.message}`);

    return NextResponse.json({ data: data || [] });

  } catch (error) {
    console.error('List prompts error:', error);
    return NextResponse.json(
      { error: '获取提示词列表失败' },
      { status: 500 }
    );
  }
}

// 创建提示词
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, content, variables, is_active } = body;

    if (!name || !content) {
      return NextResponse.json({ error: '名称和内容不能为空' }, { status: 400 });
    }

    const supabase = getSupabaseClient();

    // 创建提示词
    const { data: template, error } = await supabase
      .from('prompt_templates')
      .insert({
        name,
        description,
        content,
        variables: variables ? JSON.stringify(variables) : null,
        is_active: is_active ?? true,
        version: 1,
      })
      .select()
      .single();

    if (error) throw new Error(`创建失败: ${error.message}`);

    // 创建第一个版本记录
    await supabase
      .from('prompt_versions')
      .insert({
        template_id: template.id,
        version: 1,
        content,
        change_log: '初始版本',
      });

    return NextResponse.json({ data: template });

  } catch (error) {
    console.error('Create prompt error:', error);
    return NextResponse.json(
      { error: '创建提示词失败' },
      { status: 500 }
    );
  }
}
