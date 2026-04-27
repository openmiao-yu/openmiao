import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/storage/database/supabase-client';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const idsParam = formData.get('ids') as string | null;
    
    if (!file || !idsParam) {
      return NextResponse.json(
        { success: false, error: '缺少文件或课程ID' },
        { status: 400 }
      );
    }
    
    const ids = JSON.parse(idsParam) as number[];
    
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { success: false, error: '无效的课程ID' },
        { status: 400 }
      );
    }
    
    // 验证文件类型
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
      'image/gif',
    ];
    
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: '不支持的文件类型' },
        { status: 400 }
      );
    }
    
    // 读取文件内容
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    // 生成文件名
    const originalName = file.name;
    const timestamp = Date.now();
    const fileName = `${timestamp}-${originalName}`;
    const filePath = `courses/attachments/${fileName}`;
    
    // 上传到对象存储
    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
      .from('attachments')
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: true,
      });
    
    if (uploadError) {
      console.error('[BatchUpload] Upload error:', uploadError);
      return NextResponse.json(
        { success: false, error: '文件上传失败' },
        { status: 500 }
      );
    }
    
    // 获取公开URL
    const { data: urlData } = supabaseAdmin.storage
      .from('attachments')
      .getPublicUrl(filePath);
    
    const fileUrl = urlData.publicUrl;
    
    // 保存到 documents 表
    const { data: docData, error: docError } = await supabaseAdmin
      .from('documents')
      .insert({
        title: originalName,
        content: `课程附件：${originalName}`,
        category: '课程附件',
        file_url: fileUrl,
        file_type: file.type,
        file_size: file.size,
      })
      .select('id')
      .single();
    
    if (docError) {
      console.error('[BatchUpload] Document insert error:', docError);
      // 清理上传的文件
      await supabaseAdmin.storage.from('attachments').remove([filePath]);
      return NextResponse.json(
        { success: false, error: '保存文档信息失败' },
        { status: 500 }
      );
    }
    
    const attachmentId = docData.id;
    
    // 批量更新课程的 attachment_id
    const { error: updateError } = await supabaseAdmin
      .from('courses')
      .update({ attachment_id: attachmentId })
      .in('id', ids);
    
    if (updateError) {
      console.error('[BatchUpload] Update error:', updateError);
      // 清理已创建的文档记录
      await supabaseAdmin.from('documents').delete().eq('id', attachmentId);
      await supabaseAdmin.storage.from('attachments').remove([filePath]);
      return NextResponse.json(
        { success: false, error: '更新课程附件关联失败' },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: {
        attachmentId,
        fileUrl,
        fileName: originalName,
        updatedCount: ids.length,
      },
    });
    
  } catch (error) {
    console.error('[BatchUpload] Error:', error);
    return NextResponse.json(
      { success: false, error: '批量上传失败' },
      { status: 500 }
    );
  }
}
