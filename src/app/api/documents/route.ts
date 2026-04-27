import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 生成知识编号
function generateDocCode(id: number): string {
  return `KB${String(id).padStart(6, '0')}`;
}

// GET - 获取文档列表（支持分页、筛选）
export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const { searchParams } = new URL(request.url);
    
    const category = searchParams.get('category');
    const keyword = searchParams.get('keyword');
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const status = searchParams.get('status'); // active, inactive
    const isTop = searchParams.get('isTop'); // true, false
    const isRecommend = searchParams.get('isRecommend'); // true, false

    // 构建查询
    let query = supabase
      .from('documents')
      .select('id, title, category, content, file_url, original_filename, file_type, created_at, updated_at, is_top, is_recommend, is_active, doc_code', { count: 'exact' });

    // 筛选条件
    if (category && category !== 'all') {
      query = query.eq('category', category);
    }
    
    if (keyword) {
      query = query.or(`title.ilike.%${keyword}%,content.ilike.%${keyword}%`);
    }
    
    if (status === 'active') {
      query = query.eq('is_active', true);
    } else if (status === 'inactive') {
      query = query.eq('is_active', false);
    }
    
    if (isTop === 'true') {
      query = query.eq('is_top', true);
    }
    
    if (isRecommend === 'true') {
      query = query.eq('is_recommend', true);
    }

    // 排序和分页
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    
    const { data, error, count } = await query
      .order('is_top', { ascending: false })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) throw new Error(`获取文档列表失败: ${error.message}`);

    // 生成编号（如果没有）
    const docs = (data || []).map((doc: any) => ({
      ...doc,
      doc_code: doc.doc_code || generateDocCode(doc.id),
      content_preview: doc.content?.substring(0, 100) + (doc.content?.length > 100 ? '...' : ''),
    }));

    return NextResponse.json({
      data: docs,
      total: count || 0,
      page,
      pageSize,
      totalPages: Math.ceil((count || 0) / pageSize),
    });

  } catch (error) {
    console.error('List documents error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '服务器内部错误' },
      { status: 500 }
    );
  }
}

// POST - 创建文档
export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const body = await request.json();

    const { title, content, category, file_url, original_filename, file_type, is_top, is_recommend, is_active, tags } = body;

    if (!title) {
      return NextResponse.json({ error: '标题不能为空' }, { status: 400 });
    }

    const { data: maxData } = await supabase
      .from('documents')
      .select('id')
      .order('id', { ascending: false })
      .limit(1);
    
    const nextId = (maxData?.[0]?.id || 0) + 1;
    const docCode = generateDocCode(nextId);

    const { data, error } = await supabase
      .from('documents')
      .insert({
        title,
        content: content || '',
        category: category || '知识库',
        file_url: file_url || null,
        original_filename: original_filename || null,
        file_type: file_type || null,
        doc_code: docCode,
        is_top: is_top || false,
        is_recommend: is_recommend || false,
        is_active: is_active !== false,
        tags: tags || null,
      })
      .select()
      .single();

    if (error) throw new Error(`创建文档失败: ${error.message}`);

    return NextResponse.json({ success: true, data });

  } catch (error) {
    console.error('Create document error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '服务器内部错误' },
      { status: 500 }
    );
  }
}

// PUT - 更新文档
export async function PUT(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const body = await request.json();

    const { id, title, content, category, file_url, original_filename, file_type, is_top, is_recommend, is_active, tags } = body;

    if (!id) {
      return NextResponse.json({ error: '文档 ID 不能为空' }, { status: 400 });
    }

    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (title !== undefined) updateData.title = title;
    if (content !== undefined) updateData.content = content;
    if (category !== undefined) updateData.category = category;
    if (file_url !== undefined) updateData.file_url = file_url;
    if (original_filename !== undefined) updateData.original_filename = original_filename;
    if (file_type !== undefined) updateData.file_type = file_type;
    if (is_top !== undefined) updateData.is_top = is_top;
    if (is_recommend !== undefined) updateData.is_recommend = is_recommend;
    if (is_active !== undefined) updateData.is_active = is_active;
    if (tags !== undefined) updateData.tags = tags;

    const { data, error } = await supabase
      .from('documents')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`更新文档失败: ${error.message}`);

    return NextResponse.json({ success: true, data });

  } catch (error) {
    console.error('Update document error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '服务器内部错误' },
      { status: 500 }
    );
  }
}

// DELETE - 删除文档
export async function DELETE(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: '文档 ID 不能为空' }, { status: 400 });
    }

    const { error } = await supabase
      .from('documents')
      .delete()
      .eq('id', id);

    if (error) throw new Error(`删除文档失败: ${error.message}`);

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Delete document error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '服务器内部错误' },
      { status: 500 }
    );
  }
}
