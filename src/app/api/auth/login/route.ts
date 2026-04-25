import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';

// 密码登录
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, phone, password } = body;

    if (!password) {
      return NextResponse.json({ error: '密码不能为空' }, { status: 400 });
    }

    if (!email && !phone) {
      return NextResponse.json({ error: '邮箱或手机号至少填写一个' }, { status: 400 });
    }

    const supabase = getSupabaseClient();

    // 查询用户
    const query = email 
      ? supabase.from('users').select('*').eq('email', email).maybeSingle()
      : supabase.from('users').select('*').eq('phone', phone).maybeSingle();

    const { data: user, error } = await query;

    if (error) throw new Error(`查询用户失败: ${error.message}`);

    if (!user) {
      return NextResponse.json({ error: '用户不存在' }, { status: 401 });
    }

    if (!user.password_hash) {
      return NextResponse.json({ error: '该账号未设置密码，请使用其他方式登录' }, { status: 401 });
    }

    // 验证密码
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return NextResponse.json({ error: '密码错误' }, { status: 401 });
    }

    // 检查账号状态
    if (!user.is_active) {
      return NextResponse.json({ error: '账号已被禁用' }, { status: 403 });
    }

    // 更新登录信息
    await supabase
      .from('users')
      .update({
        last_login_at: new Date().toISOString(),
        last_login_ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '',
        login_count: (user.login_count || 0) + 1,
      })
      .eq('id', user.id);

    // 生成 token
    const token = Buffer.from(`${user.id}:${Date.now()}`).toString('base64');

    // 设置 cookie
    const cookieStore = await cookies();
    cookieStore.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.COZE_PROJECT_ENV === 'PROD',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 天
      path: '/',
    });

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          phone: user.phone,
          nickname: user.nickname,
          avatar_url: user.avatar_url,
          member_type: user.member_type,
          member_expire_at: user.member_expire_at,
          is_verified: user.is_verified,
          created_at: user.created_at,
        },
        token,
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '登录失败' },
      { status: 500 }
    );
  }
}
