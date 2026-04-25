import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { cookies } from 'next/headers';

// 手机号 + 验证码登录
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phone, code } = body;

    if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
      return NextResponse.json({ error: '请输入正确的手机号' }, { status: 400 });
    }

    if (!code) {
      return NextResponse.json({ error: '请输入验证码' }, { status: 400 });
    }

    const supabase = getSupabaseClient();

    // 验证短信验证码
    const { data: smsCode, error: smsError } = await supabase
      .from('sms_codes')
      .select('*')
      .eq('phone', phone)
      .eq('code', code)
      .in('type', ['login', 'register']) // 登录或注册验证码都可用于登录
      .eq('used', false)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (smsError) throw new Error(`查询验证码失败: ${smsError.message}`);

    if (!smsCode) {
      return NextResponse.json({ error: '验证码无效或已过期' }, { status: 400 });
    }

    // 标记验证码已使用
    await supabase
      .from('sms_codes')
      .update({ used: true })
      .eq('id', smsCode.id);

    // 查询或创建用户
    let { data: user, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('phone', phone)
      .eq('is_active', true)
      .maybeSingle();

    if (userError) throw new Error(`查询用户失败: ${userError.message}`);

    // 如果用户不存在，自动注册
    if (!user) {
      const { data: newUser, error: createError } = await supabase
        .from('users')
        .insert({
          phone,
          nickname: `用户${phone.slice(-4)}`,
          is_verified: true,
          member_type: 'basic',
        })
        .select('*')
        .single();

      if (createError) throw new Error(`创建用户失败: ${createError.message}`);
      user = newUser;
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
    console.error('SMS Login error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '登录失败' },
      { status: 500 }
    );
  }
}
