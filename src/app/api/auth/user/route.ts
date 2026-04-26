import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { cookies } from 'next/headers';

// 获取当前登录用户
export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token')?.value;

    if (!token) {
      return NextResponse.json({ success: false, error: '未登录', user: null });
    }

    // 解析 token 获取用户 ID
    const decoded = Buffer.from(token, 'base64').toString('utf-8');
    const userId = parseInt(decoded.split(':')[0], 10);

    if (!userId) {
      return NextResponse.json({ success: false, error: '无效token', user: null });
    }

    const supabase = getSupabaseClient();
    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, phone, nickname, avatar_url, member_type, member_expire_at, is_verified, is_active, last_login_at, login_count, created_at, role')
      .eq('id', userId)
      .eq('is_active', true)
      .maybeSingle();

    if (error) throw new Error(`查询用户失败: ${error.message}`);

    if (!user) {
      return NextResponse.json({ success: false, error: '用户不存在', user: null });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        nickname: user.nickname,
        avatar_url: user.avatar_url,
        member_type: user.member_type,
        member_expire_at: user.member_expire_at,
        is_verified: user.is_verified,
        is_active: user.is_active,
        last_login_at: user.last_login_at,
        login_count: user.login_count,
        created_at: user.created_at,
        role: user.role,
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    return NextResponse.json({ error: '获取用户信息失败' }, { status: 500 });
  }
}
