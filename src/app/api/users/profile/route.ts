import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 获取当前用户信息
export async function GET(request: NextRequest) {
  try {
    // 获取 Authorization header
    const authHeader = request.headers.get('Authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (!token) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const supabase = getSupabaseClient();

    // 验证 token 并获取用户信息
    const { data: user, error } = await supabase
      .from('users')
      .select(`
        id, email, phone, nickname, avatar_url,
        member_type, member_expire_at,
        role, is_verified, is_active,
        login_count, last_login_at,
        created_at, updated_at
      `)
      .eq('id', parseInt(token))
      .single();

    if (error || !user) {
      return NextResponse.json({ success: false, error: '用户不存在' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      user,
    });
  } catch (error: any) {
    console.error('[Profile] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// 更新用户资料
export async function PUT(request: NextRequest) {
  try {
    const authHeader = request.headers.get('Authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (!token) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const body = await request.json();
    const { nickname, phone } = body;

    if (!nickname || !nickname.trim()) {
      return NextResponse.json({ success: false, error: '昵称不能为空' }, { status: 400 });
    }

    const supabase = getSupabaseClient();

    const updateData: any = {
      nickname: nickname.trim(),
      updated_at: new Date().toISOString(),
    };

    // 如果提供了手机号则更新
    if (phone !== undefined) {
      updateData.phone = phone?.trim() || null;
    }

    const { data, error } = await supabase
      .from('users')
      .update(updateData)
      .eq('id', parseInt(token))
      .select(`
        id, email, phone, nickname, avatar_url,
        member_type, member_expire_at,
        role, is_verified, is_active,
        created_at, updated_at
      `)
      .single();

    if (error) {
      console.error('[Profile Update] Error:', error);
      return NextResponse.json({ success: false, error: '更新失败' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      user: data,
    });
  } catch (error: any) {
    console.error('[Profile Update] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
