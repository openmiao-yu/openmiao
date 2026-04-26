import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 更新用户角色
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, role } = body;

    if (!userId || !role) {
      return NextResponse.json({ success: false, error: '缺少必要参数' }, { status: 400 });
    }

    // 验证角色值
    const validRoles = ['user', 'member', 'admin', 'partner'];
    if (!validRoles.includes(role)) {
      return NextResponse.json({ success: false, error: '无效的角色值' }, { status: 400 });
    }

    const supabase = getSupabaseClient();

    const { error } = await supabase
      .from('users')
      .update({
        role,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (error) throw new Error(error.message);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[UserRole] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
