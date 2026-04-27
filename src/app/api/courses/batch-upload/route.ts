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
    
    // 1. 先查询选中课程，获取它们的 course_code 和 course_name
    const { data: courses, error: courseError } = await supabaseAdmin
      .from('courses')
      .select('id, course_code, course_name')
      .in('id', ids);
    
    if (courseError) {
      return NextResponse.json(
        { success: false, error: '查询课程信息失败' },
        { status: 500 }
      );
    }
    
    // 2. 按 course_code 或 course_name 分组（优先使用 course_code）
    // 从课程名称中提取基准名称（去掉期次信息）
    const getBaseName = (name: string | null): string => {
      if (!name) return '';
      // 去掉 "第X期"、"第X期(周末班)" 等期次信息
      return name.replace(/第[一二三四五六七八九十百千万\d]+期[^：:；;]*/g, '').trim() || name;
    };
    
    const groupKeyMap: Record<string, string[]> = {};
    for (const course of courses || []) {
      // 优先使用 course_code，否则使用提取的基准课程名
      const groupKey = course.course_code || getBaseName(course.course_name);
      if (!groupKey) continue;
      
      if (!groupKeyMap[groupKey]) {
        groupKeyMap[groupKey] = [];
      }
      groupKeyMap[groupKey].push(String(course.id));
    }
    
    const groupKeys = Object.keys(groupKeyMap);
    
    // 3. 查询这些课程是否已有附件
    const { data: existingCourses } = await supabaseAdmin
      .from('courses')
      .select('id, course_code, course_name, attachment_id')
      .in('course_code', groupKeys.filter(k => k !== ''))
      .not('attachment_id', 'is', null);
    
    // 也通过 course_name 查询
    const baseNames = groupKeys.filter(k => !groupKeys.includes(k)).map(k => getBaseName(k));
    const { data: existingByName } = await supabaseAdmin
      .from('courses')
      .select('id, course_name, attachment_id')
      .in('course_name', baseNames)
      .not('attachment_id', 'is', null);
    
    // 建立 groupKey -> attachmentId 的映射
    const existingAttachments: Record<string, number> = {};
    
    // 从 course_code 匹配
    for (const course of existingCourses || []) {
      if (course.course_code && course.attachment_id) {
        existingAttachments[course.course_code] = course.attachment_id;
      }
    }
    
    // 从 course_name 匹配
    for (const course of existingByName || []) {
      const baseName = getBaseName(course.course_name);
      if (!existingAttachments[baseName] && course.attachment_id) {
        existingAttachments[baseName] = course.attachment_id;
      }
    }
    
    const originalName = file.name;
    let attachmentId: number | null = null;
    let fileUrl: string | null = null;
    
    // 4. 确定需要创建的附件
    const codesNeedingAttachment = groupKeys.filter(code => !existingAttachments[code]);
    
    if (codesNeedingAttachment.length > 0) {
      // 需要上传文件并创建新附件
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      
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
      
      fileUrl = urlData.publicUrl;
      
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
        await supabaseAdmin.storage.from('attachments').remove([filePath]);
        return NextResponse.json(
          { success: false, error: '保存文档信息失败' },
          { status: 500 }
        );
      }
      
      attachmentId = docData.id;
      
      // 将这个新附件ID记录到已有附件映射中，供后续关联使用
      for (const code of codesNeedingAttachment) {
        existingAttachments[code] = attachmentId!;
      }
    }
    
    // 5. 批量更新课程的 attachment_id
    const updates: { ids: string[], attachmentId: number }[] = [];
    for (const [code, courseIds] of Object.entries(groupKeyMap)) {
      const attId = existingAttachments[code];
      if (attId) {
        updates.push({ ids: courseIds, attachmentId: attId });
      }
    }
    
    let totalUpdated = 0;
    
    // 执行批量更新
    for (const update of updates) {
      const { error: updateError } = await supabaseAdmin
        .from('courses')
        .update({ attachment_id: update.attachmentId })
        .in('id', update.ids.map(id => parseInt(id)));
      
      if (!updateError) {
        totalUpdated += update.ids.length;
      }
    }
    
    return NextResponse.json({
      success: true,
      data: {
        attachmentId,
        fileUrl,
        fileName: originalName,
        updatedGroups: updates.length,
        totalCourses: ids.length,
        updatedCount: totalUpdated,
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
