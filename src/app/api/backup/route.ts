import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// GET - 导出所有数据
export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();

    // 1. 导出用户数据（排除敏感信息如 password_hash）
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select(`
        id, email, phone, nickname, avatar_url,
        wechat_openid, wechat_unionid,
        is_active, is_verified,
        member_type, member_expire_at,
        login_count, last_login_at,
        created_at, updated_at
      `);

    if (usersError) {
      console.error('[Backup] Users export error:', usersError);
      return NextResponse.json({ success: false, error: '导出用户数据失败' }, { status: 500 });
    }

    // 2. 导出知识库文档
    const { data: documents, error: documentsError } = await supabase
      .from('documents')
      .select('*');

    if (documentsError) {
      console.error('[Backup] Documents export error:', documentsError);
      return NextResponse.json({ success: false, error: '导出文档数据失败' }, { status: 500 });
    }

    // 3. 导出对话会话
    const { data: conversations, error: conversationsError } = await supabase
      .from('conversations')
      .select('*');

    if (conversationsError) {
      console.error('[Backup] Conversations export error:', conversationsError);
      return NextResponse.json({ success: false, error: '导出会话数据失败' }, { status: 500 });
    }

    // 4. 导出消息记录
    const { data: messages, error: messagesError } = await supabase
      .from('messages')
      .select('*');

    if (messagesError) {
      console.error('[Backup] Messages export error:', messagesError);
      return NextResponse.json({ success: false, error: '导出消息数据失败' }, { status: 500 });
    }

    // 5. 导出提示词模板
    const { data: prompts, error: promptsError } = await supabase
      .from('prompt_templates')
      .select('*');

    if (promptsError) {
      console.error('[Backup] Prompts export error:', promptsError);
      return NextResponse.json({ success: false, error: '导出提示词失败' }, { status: 500 });
    }

    // 6. 导出提示词版本
    const { data: promptVersions, error: promptVersionsError } = await supabase
      .from('prompt_versions')
      .select('*');

    if (promptVersionsError) {
      console.error('[Backup] Prompt versions export error:', promptVersionsError);
      return NextResponse.json({ success: false, error: '导出提示词版本失败' }, { status: 500 });
    }

    // 7. 导出课程数据（如果表存在）
    let courses: any[] = [];
    const { data: coursesData, error: coursesError } = await supabase
      .from('courses')
      .select('*');
    
    if (!coursesError && coursesData) {
      courses = coursesData;
    }

    // 构建备份数据
    const backupData = {
      version: '1.0',
      created_at: new Date().toISOString(),
      tables: {
        users,
        documents,
        conversations,
        messages,
        prompt_templates: prompts,
        prompt_versions: promptVersions,
        courses,
      },
    };

    // 返回 JSON 格式的备份数据
    return NextResponse.json({
      success: true,
      data: backupData,
      filename: `backup-${new Date().toISOString().split('T')[0]}.json`,
    });
  } catch (error: any) {
    console.error('[Backup] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST - 导入数据（恢复备份）
export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const body = await request.json();
    const { backup, options } = body;

    // 验证备份数据格式
    if (!backup || !backup.version || !backup.tables) {
      return NextResponse.json({ success: false, error: '无效的备份文件格式' }, { status: 400 });
    }

    // options.merge: true 表示合并模式（不覆盖已有数据），false 表示替换模式
    const mergeMode = options?.merge !== false;

    const results: any = {
      users: { imported: 0, skipped: 0 },
      documents: { imported: 0, skipped: 0 },
      conversations: { imported: 0, skipped: 0 },
      messages: { imported: 0, skipped: 0 },
      prompt_templates: { imported: 0, skipped: 0 },
      prompt_versions: { imported: 0, skipped: 0 },
      courses: { imported: 0, skipped: 0 },
    };

    // 导入用户数据
    if (backup.tables.users && backup.tables.users.length > 0) {
      for (const user of backup.tables.users) {
        try {
          // 检查是否已存在（通过 email 或 phone）
          const { data: existing } = await supabase
            .from('users')
            .select('id')
            .or(`email.eq.${user.email},phone.eq.${user.phone}`)
            .single();

          if (existing) {
            if (!mergeMode) {
              // 替换模式：更新已有记录
              await supabase
                .from('users')
                .update({
                  nickname: user.nickname,
                  avatar_url: user.avatar_url,
                  is_active: user.is_active,
                  is_verified: user.is_verified,
                  member_type: user.member_type,
                  member_expire_at: user.member_expire_at,
                  login_count: user.login_count,
                  last_login_at: user.last_login_at,
                  updated_at: new Date().toISOString(),
                })
                .eq('id', existing.id);
            }
            results.users.skipped++;
          } else {
            // 插入新记录（排除 id 和 password_hash）
            const { id, password_hash, ...userData } = user;
            await supabase.from('users').insert(userData);
            results.users.imported++;
          }
        } catch (e) {
          console.error('[Restore] User import error:', e);
        }
      }
    }

    // 导入知识库文档
    if (backup.tables.documents && backup.tables.documents.length > 0) {
      for (const doc of backup.tables.documents) {
        try {
          const { data: existing } = await supabase
            .from('documents')
            .select('id')
            .eq('title', doc.title)
            .single();

          if (existing) {
            if (!mergeMode) {
              await supabase
                .from('documents')
                .update({
                  content: doc.content,
                  category: doc.category,
                  embedding: doc.embedding,
                  updated_at: new Date().toISOString(),
                })
                .eq('id', existing.id);
            }
            results.documents.skipped++;
          } else {
            const { id, ...docData } = doc;
            await supabase.from('documents').insert(docData);
            results.documents.imported++;
          }
        } catch (e) {
          console.error('[Restore] Document import error:', e);
        }
      }
    }

    // 导入提示词模板
    if (backup.tables.prompt_templates && backup.tables.prompt_templates.length > 0) {
      for (const prompt of backup.tables.prompt_templates) {
        try {
          const { data: existing } = await supabase
            .from('prompt_templates')
            .select('id')
            .eq('name', prompt.name)
            .single();

          if (existing) {
            if (!mergeMode) {
              await supabase
                .from('prompt_templates')
                .update({
                  description: prompt.description,
                  content: prompt.content,
                  variables: prompt.variables,
                  is_active: prompt.is_active,
                  updated_at: new Date().toISOString(),
                })
                .eq('id', existing.id);
            }
            results.prompt_templates.skipped++;
          } else {
            const { id, ...promptData } = prompt;
            await supabase.from('prompt_templates').insert(promptData);
            results.prompt_templates.imported++;
          }
        } catch (e) {
          console.error('[Restore] Prompt import error:', e);
        }
      }
    }

    // 导入课程数据
    if (backup.tables.courses && backup.tables.courses.length > 0) {
      for (const course of backup.tables.courses) {
        try {
          const { data: existing } = await supabase
            .from('courses')
            .select('id')
            .eq('course_name', course.course_name)
            .eq('start_date', course.start_date)
            .single();

          if (existing) {
            if (!mergeMode) {
              await supabase
                .from('courses')
                .update({
                  course_description: course.course_description,
                  region: course.region,
                  end_date: course.end_date,
                  days: course.days,
                  price: course.price,
                  price_unit: course.price_unit,
                  course_url: course.course_url,
                  instructor: course.instructor,
                  attachment_url: course.attachment_url,
                  updated_at: new Date().toISOString(),
                })
                .eq('id', existing.id);
            }
            results.courses.skipped++;
          } else {
            const { id, ...courseData } = course;
            await supabase.from('courses').insert(courseData);
            results.courses.imported++;
          }
        } catch (e) {
          console.error('[Restore] Course import error:', e);
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: '数据恢复完成',
      results,
    });
  } catch (error: any) {
    console.error('[Restore] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
