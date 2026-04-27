import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/storage/database/supabase-client';

// 获取课程附件详情
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const courseId = parseInt(id);
    
    if (isNaN(courseId)) {
      return NextResponse.json(
        { success: false, error: '无效的课程ID' },
        { status: 400 }
      );
    }
    
    // 获取课程信息
    const { data: course, error: courseError } = await supabaseAdmin
      .from('courses')
      .select('id, course_name, attachment_id')
      .eq('id', courseId)
      .single();
    
    if (courseError || !course) {
      return NextResponse.json(
        { success: false, error: '课程不存在' },
        { status: 404 }
      );
    }
    
    if (!course.attachment_id) {
      return NextResponse.json({
        success: true,
        data: null,
      });
    }
    
    // 获取附件详情
    const { data: doc, error: docError } = await supabaseAdmin
      .from('documents')
      .select('id, title, file_url, file_type, file_size')
      .eq('id', course.attachment_id)
      .single();
    
    if (docError || !doc) {
      return NextResponse.json({
        success: true,
        data: null,
      });
    }
    
    return NextResponse.json({
      success: true,
      data: {
        id: doc.id,
        title: doc.title,
        fileUrl: doc.file_url,
        fileType: doc.file_type,
        fileSize: doc.file_size,
      },
    });
    
  } catch (error) {
    console.error('[Attachment] Error:', error);
    return NextResponse.json(
      { success: false, error: '获取附件失败' },
      { status: 500 }
    );
  }
}
