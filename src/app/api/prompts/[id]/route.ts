import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 获取单个提示词
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = getSupabaseClient();

    // 获取提示词
    const { data: template, error } = await supabase
      .from('prompt_templates')
      .select(`
        *,
        creator:created_by(id, nickname)
      `)
      .eq('id', parseInt(id, 10))
      .single();

    if (error) throw new Error(`查询失败: ${error.message}`);

    // 获取版本历史
    const { data: versions } = await supabase
      .from('prompt_versions')
      .select(`
        *,
        editor:created_by(id, nickname)
      `)
      .eq('template_id', parseInt(id, 10))
      .order('version', { ascending: false });

    return NextResponse.json({
      data: {
        ...template,
        versions: versions || [],
      }
    });

  } catch (error) {
    console.error('Get prompt error:', error);
    return NextResponse.json(
      { error: '获取提示词失败' },
      { status: 500 }
    );
  }
}

// 更新提示词
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { content, change_log, name, description, is_active } = body;

    if (!content) {
      return NextResponse.json({ error: '内容不能为空' }, { status: 400 });
    }

    const supabase = getSupabaseClient();

    // 获取当前版本号
    const { data: current } = await supabase
      .from('prompt_templates')
      .select('version')
      .eq('id', parseInt(id, 10))
      .single();

    if (!current) {
      return NextResponse.json({ error: '提示词不存在' }, { status: 404 });
    }

    const newVersion = current.version + 1;

    // 更新提示词
    const { data: template, error } = await supabase
      .from('prompt_templates')
      .update({
        content,
        name: name !== undefined ? name : undefined,
        description: description !== undefined ? description : undefined,
        is_active: is_active !== undefined ? is_active : undefined,
        version: newVersion,
        updated_at: new Date().toISOString(),
      })
      .eq('id', parseInt(id, 10))
      .select()
      .single();

    if (error) throw new Error(`更新失败: ${error.message}`);

    // 创建版本记录
    await supabase
      .from('prompt_versions')
      .insert({
        template_id: parseInt(id, 10),
        version: newVersion,
        content,
        change_log: change_log || '版本更新',
      });

    return NextResponse.json({ data: template });

  } catch (error) {
    console.error('Update prompt error:', error);
    return NextResponse.json(
      { error: '更新提示词失败' },
      { status: 500 }
    );
  }
}

// 删除提示词
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = getSupabaseClient();

    const { error } = await supabase
      .from('prompt_templates')
      .delete()
      .eq('id', parseInt(id, 10));

    if (error) throw new Error(`删除失败: ${error.message}`);

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Delete prompt error:', error);
    return NextResponse.json(
      { error: '删除提示词失败' },
      { status: 500 }
    );
  }
}
