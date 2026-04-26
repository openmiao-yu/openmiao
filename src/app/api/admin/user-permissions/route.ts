import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 获取用户的权限列表
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ success: false, error: '缺少用户ID' }, { status: 400 });
    }

    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from('user_permissions')
      .select('permission_key')
      .eq('user_id', parseInt(userId));

    if (error) throw new Error(error.message);

    return NextResponse.json({
      success: true,
      data: data?.map((d: any) => d.permission_key) || [],
    });
  } catch (error: any) {
    console.error('[UserPermissions] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// 更新用户的权限
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, permissions } = body;

    if (!userId) {
      return NextResponse.json({ success: false, error: '缺少用户ID' }, { status: 400 });
    }

    const supabase = getSupabaseClient();

    // 获取当前用户（用于记录 granted_by）
    const authHeader = request.headers.get('Authorization');
    const adminId = authHeader?.replace('Bearer ', '');

    // 删除现有权限
    await supabase
      .from('user_permissions')
      .delete()
      .eq('user_id', userId);

    // 插入新权限
    if (permissions && permissions.length > 0) {
      const insertData = permissions.map((permKey: string) => ({
        user_id: userId,
        permission_key: permKey,
        granted_by: adminId ? parseInt(adminId) : null,
      }));

      const { error } = await supabase
        .from('user_permissions')
        .insert(insertData);

      if (error) throw new Error(error.message);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[UserPermissions] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
