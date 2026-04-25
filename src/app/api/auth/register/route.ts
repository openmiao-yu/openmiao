import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';

// 注册
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, phone, nickname, code } = body;

    // 验证必填参数
    if (!password) {
      return NextResponse.json({ error: '密码不能为空' }, { status: 400 });
    }

    // 邮箱或手机号至少提供一个
    if (!email && !phone) {
      return NextResponse.json({ error: '邮箱或手机号至少填写一个' }, { status: 400 });
    }

    // 如果提供了手机号，需要验证码
    if (phone && !code) {
      return NextResponse.json({ error: '手机号注册需要验证码' }, { status: 400 });
    }

    const supabase = getSupabaseClient();

    // 检查邮箱是否已存在
    if (email) {
      const { data: existingEmail } = await supabase
        .from('users')
        .select('id')
        .eq('email', email)
        .maybeSingle();

      if (existingEmail) {
        return NextResponse.json({ error: '该邮箱已被注册' }, { status: 400 });
      }
    }

    // 检查手机号是否已存在
    if (phone) {
      const { data: existingPhone } = await supabase
        .from('users')
        .select('id')
        .eq('phone', phone)
        .maybeSingle();

      if (existingPhone) {
        return NextResponse.json({ error: '该手机号已被注册' }, { status: 400 });
      }

      // 验证短信验证码
      const { data: smsCode } = await supabase
        .from('sms_codes')
        .select('*')
        .eq('phone', phone)
        .eq('code', code)
        .eq('type', 'register')
        .eq('used', false)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!smsCode) {
        return NextResponse.json({ error: '验证码无效或已过期' }, { status: 400 });
      }

      // 标记验证码已使用
      await supabase
        .from('sms_codes')
        .update({ used: true })
        .eq('id', smsCode.id);
    }

    // 加密密码
    const password_hash = await bcrypt.hash(password, 10);

    // 创建用户
    const { data: newUser, error } = await supabase
      .from('users')
      .insert({
        email,
        phone,
        password_hash,
        nickname: nickname || (email ? email.split('@')[0] : phone),
        is_verified: !!phone,
        member_type: 'basic', // 默认 basic 会员
      })
      .select('id, email, phone, nickname, avatar_url, member_type, created_at')
      .single();

    if (error) throw new Error(`创建用户失败: ${error.message}`);

    // 生成 session token（简化版，实际应使用 JWT 或 session）
    const token = Buffer.from(`${newUser.id}:${Date.now()}`).toString('base64');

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
        user: newUser,
        token,
      }
    });

  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '注册失败' },
      { status: 500 }
    );
  }
}
