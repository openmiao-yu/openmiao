import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// GET - 获取分类列表
export async function GET() {
  try {
    const supabase = getSupabaseClient();
    
    const { data: categories, error } = await supabase
      .from('document_categories')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error) {
      return NextResponse.json({ error: '获取分类失败' }, { status: 500 });
    }

    // 构建树形结构
    const tree = buildTree(categories || []);
    return NextResponse.json(tree);
  } catch (error) {
    console.error('[Categories GET] Error:', error);
    return NextResponse.json({ error: '获取分类失败' }, { status: 500 });
  }
}

// POST - 创建分类
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, parent_id, sort_order } = body;

    if (!name) {
      return NextResponse.json({ error: '分类名称不能为空' }, { status: 400 });
    }

    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('document_categories')
      .insert({
        name,
        parent_id: parent_id || null,
        sort_order: sort_order || 0,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: '创建分类失败' }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('[Categories POST] Error:', error);
    return NextResponse.json({ error: '创建分类失败' }, { status: 500 });
  }
}

// PUT - 更新分类
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, parent_id, sort_order } = body;

    if (!id) {
      return NextResponse.json({ error: '缺少分类ID' }, { status: 400 });
    }

    const supabase = getSupabaseClient();
    
    const updateData: any = { updated_at: new Date().toISOString() };
    if (name !== undefined) updateData.name = name;
    if (parent_id !== undefined) updateData.parent_id = parent_id;
    if (sort_order !== undefined) updateData.sort_order = sort_order;

    const { data, error } = await supabase
      .from('document_categories')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: '更新分类失败' }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('[Categories PUT] Error:', error);
    return NextResponse.json({ error: '更新分类失败' }, { status: 500 });
  }
}

// DELETE - 删除分类
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: '缺少分类ID' }, { status: 400 });
    }

    const supabase = getSupabaseClient();

    // 检查是否有子分类
    const { data: children } = await supabase
      .from('document_categories')
      .select('id')
      .eq('parent_id', id);

    if (children && children.length > 0) {
      return NextResponse.json({ error: '请先删除子分类' }, { status: 400 });
    }

    // 检查是否有文档使用该分类
    const { data: docs } = await supabase
      .from('documents')
      .select('id')
      .eq('category', id.toString());

    if (docs && docs.length > 0) {
      // 将文档转移到"未分类"
      await supabase
        .from('documents')
        .update({ category: '知识库' })
        .eq('category', id.toString());
    }

    const { error } = await supabase
      .from('document_categories')
      .delete()
      .eq('id', id);

    if (error) {
      return NextResponse.json({ error: '删除分类失败' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Categories DELETE] Error:', error);
    return NextResponse.json({ error: '删除分类失败' }, { status: 500 });
  }
}

// 构建树形结构
function buildTree(categories: any[]): any[] {
  const map = new Map();
  const roots: any[] = [];

  categories.forEach(cat => {
    map.set(cat.id, { ...cat, children: [] });
  });

  categories.forEach(cat => {
    const node = map.get(cat.id);
    if (cat.parent_id && map.has(cat.parent_id)) {
      map.get(cat.parent_id).children.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}
