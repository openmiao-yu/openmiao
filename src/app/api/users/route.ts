import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 获取用户列表（管理员）
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const pageSize = parseInt(searchParams.get('pageSize') || '20', 10);
    const keyword = searchParams.get('keyword') || '';
    const memberType = searchParams.get('memberType') || '';

    const supabase = getSupabaseClient();
    
    let query = supabase
      .from('users')
      .select('id, email, phone, nickname, avatar_url, member_type, member_expire_at, is_verified, is_active, login_count, last_login_at, last_login_ip, created_at', { count: 'exact' });

    // 搜索条件
    if (keyword) {
      query = query.or(`email.ilike.%${keyword}%,phone.ilike.%${keyword}%,nickname.ilike.%${keyword}%`);
    }

    if (memberType) {
      query = query.eq('member_type', memberType);
    }

    // 分页
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to).order('created_at', { ascending: false });

    const { data, error, count } = await query;

    if (error) throw new Error(`查询用户失败: ${error.message}`);

    return NextResponse.json({
      data: data || [],
      pagination: {
        page,
        pageSize,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / pageSize),
      }
    });

  } catch (error) {
    console.error('List users error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '获取用户列表失败' },
      { status: 500 }
    );
  }
}
