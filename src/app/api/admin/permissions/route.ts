import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 获取所有权限列表
export async function GET() {
  try {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from('partner_permissions')
      .select('*')
      .order('category', { ascending: true });

    if (error) throw new Error(error.message);

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error('[Permissions] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
