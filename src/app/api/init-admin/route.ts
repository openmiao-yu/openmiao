import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import bcrypt from 'bcryptjs';

// 初始化管理员账号
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { secret } = body;

    // 简单的密钥验证
    if (secret !== 'init-admin-2026') {
      return NextResponse.json({ error: '无效的密钥' }, { status: 401 });
    }

    const supabase = getSupabaseClient();

    // 检查 admin 用户是否已存在
    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('email', 'admin@miaoxiao.com')
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ success: true, message: 'admin 用户已存在' });
    }

    // 创建 admin 用户
    const password_hash = await bcrypt.hash('Admin@123456', 10);
    
    const { error } = await supabase
      .from('users')
      .insert({
        email: 'admin@miaoxiao.com',
        phone: '13800138000',
        password_hash,
        nickname: '系统管理员',
        member_type: 'vip',
        is_active: true,
        is_verified: true,
        role: 'admin',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

    if (error) {
      return NextResponse.json({ error: `创建失败: ${error.message}` }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      message: 'admin 用户创建成功',
      credentials: {
        email: 'admin@miaoxiao.com',
        password: 'Admin@123456'
      }
    });
  } catch (err) {
    console.error('Init admin error:', err);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}
