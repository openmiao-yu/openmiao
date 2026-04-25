import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { cookies } from 'next/headers';

// 获取/更新单个用户
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = getSupabaseClient();

    // 获取当前登录用户
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token')?.value;

    let currentUserId: number | null = null;
    if (token) {
      const decoded = Buffer.from(token, 'base64').toString('utf-8');
      currentUserId = parseInt(decoded.split(':')[0], 10);
    }

    // 只有本人或管理员可以查看
    if (!currentUserId || currentUserId !== parseInt(id, 10)) {
      return NextResponse.json({ error: '无权访问' }, { status: 403 });
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, phone, nickname, avatar_url, member_type, member_expire_at, is_verified, is_active, login_count, last_login_at, last_login_ip, created_at, updated_at')
      .eq('id', parseInt(id, 10))
      .maybeSingle();

    if (error) throw new Error(`查询用户失败: ${error.message}`);

    if (!user) {
      return NextResponse.json({ error: '用户不存在' }, { status: 404 });
    }

    return NextResponse.json({ data: user });

  } catch (error) {
    console.error('Get user error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '获取用户信息失败' },
      { status: 500 }
    );
  }
}

// 更新用户信息
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const supabase = getSupabaseClient();

    // 获取当前登录用户
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token')?.value;

    let currentUserId: number | null = null;
    if (token) {
      const decoded = Buffer.from(token, 'base64').toString('utf-8');
      currentUserId = parseInt(decoded.split(':')[0], 10);
    }

    // 只有本人可以更新自己的信息
    if (!currentUserId || currentUserId !== parseInt(id, 10)) {
      return NextResponse.json({ error: '无权修改' }, { status: 403 });
    }

    const allowedFields = ['nickname', 'avatar_url'];
    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    }

    const { data: user, error } = await supabase
      .from('users')
      .update(updateData)
      .eq('id', parseInt(id, 10))
      .select('id, email, phone, nickname, avatar_url, member_type, member_expire_at, is_verified, created_at')
      .single();

    if (error) throw new Error(`更新用户失败: ${error.message}`);

    return NextResponse.json({ success: true, data: user });

  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '更新用户信息失败' },
      { status: 500 }
    );
  }
}
