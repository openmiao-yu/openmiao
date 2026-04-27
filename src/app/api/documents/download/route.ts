import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// GET - 下载文档文件
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const docId = searchParams.get('id');

    if (!docId) {
      return NextResponse.json({ error: '缺少文档ID' }, { status: 400 });
    }

    const supabase = getSupabaseClient();
    const { data: doc, error } = await supabase
      .from('documents')
      .select('file_url, original_filename, title, file_type')
      .eq('id', docId)
      .single();

    if (error || !doc) {
      return NextResponse.json({ error: '文档不存在' }, { status: 404 });
    }

    if (!doc.file_url) {
      return NextResponse.json({ error: '该文档没有附件' }, { status: 404 });
    }

    // 从签名 URL 获取文件名
    const urlObj = new URL(doc.file_url);
    const key = urlObj.pathname.split('/').pop()?.split('?')[0] || doc.original_filename || 'download';
    
    // 设置响应头，强制下载
    const filename = doc.original_filename || `${doc.title}.${doc.file_type || 'bin'}`;
    const encodedFilename = encodeURIComponent(filename);
    
    return NextResponse.redirect(doc.file_url);
  } catch (error) {
    console.error('[Document Download] Error:', error);
    return NextResponse.json({ error: '下载失败' }, { status: 500 });
  }
}

// POST - 批量下载文档
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ids } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: '请选择要下载的文档' }, { status: 400 });
    }

    const supabase = getSupabaseClient();
    const { data: docs, error } = await supabase
      .from('documents')
      .select('id, file_url, original_filename, title, file_type')
      .in('id', ids);

    if (error) {
      return NextResponse.json({ error: '查询失败' }, { status: 500 });
    }

    // 返回有附件的文档列表
    const downloadable = docs?.filter(doc => doc.file_url) || [];
    const noAttachment = docs?.filter(doc => !doc.file_url) || [];

    return NextResponse.json({
      success: true,
      data: {
        total: ids.length,
        downloadable: downloadable,
        noAttachment: noAttachment,
        message: `共 ${ids.length} 篇文档，其中 ${downloadable.length} 篇有附件可下载`
      }
    });
  } catch (error) {
    console.error('[Document Batch Download] Error:', error);
    return NextResponse.json({ error: '批量下载查询失败' }, { status: 500 });
  }
}
