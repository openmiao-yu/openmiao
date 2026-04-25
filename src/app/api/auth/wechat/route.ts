import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { cookies } from 'next/headers';
import crypto from 'crypto';

/**
 * 微信扫码登录 API
 * 
 * 需要配置以下环境变量：
 * - WECHAT_APP_ID: 微信开放平台应用ID
 * - WECHAT_APP_SECRET: 微信开放平台应用密钥
 * - WECHAT_REDIRECT_URI: 授权回调地址
 */

// 获取微信授权链接
export async function GET(request: NextRequest) {
  try {
    // 检查是否配置了微信参数
    const appId = process.env.WECHAT_APP_ID;
    const appSecret = process.env.WECHAT_APP_SECRET;
    const redirectUri = process.env.WECHAT_REDIRECT_URI || `${process.env.COZE_PROJECT_DOMAIN_DEFAULT}/api/auth/wechat/callback`;

    if (!appId || !appSecret) {
      return NextResponse.json({
        error: '微信登录未配置',
        hint: '请配置 WECHAT_APP_ID 和 WECHAT_APP_SECRET 环境变量'
      }, { status: 503 });
    }

    // 生成 state 参数防止 CSRF
    const state = crypto.randomBytes(16).toString('hex');

    // 保存 state 到 cookie
    const cookieStore = await cookies();
    cookieStore.set('wechat_state', state, {
      httpOnly: true,
      secure: process.env.COZE_PROJECT_ENV === 'PROD',
      sameSite: 'lax',
      maxAge: 60 * 5, // 5 分钟
      path: '/',
    });

    // 微信授权链接
    const authUrl = new URL('https://open.weixin.qq.com/connect/qrconnect');
    authUrl.searchParams.set('appid', appId);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'snsapi_login');
    authUrl.searchParams.set('state', state);

    return NextResponse.json({
      success: true,
      data: {
        auth_url: authUrl.toString(),
      }
    });

  } catch (error) {
    console.error('WeChat auth error:', error);
    return NextResponse.json(
      { error: '获取微信授权失败' },
      { status: 500 }
    );
  }
}

// 微信回调处理
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, state } = body;

    if (!code) {
      return NextResponse.json({ error: '授权码不能为空' }, { status: 400 });
    }

    const appId = process.env.WECHAT_APP_ID;
    const appSecret = process.env.WECHAT_APP_SECRET;

    if (!appId || !appSecret) {
      return NextResponse.json({
        error: '微信登录未配置',
        hint: '请配置 WECHAT_APP_ID 和 WECHAT_APP_SECRET 环境变量'
      }, { status: 503 });
    }

    // 验证 state（如果提供了）
    // if (state) {
    //   const cookieStore = await cookies();
    //   const savedState = cookieStore.get('wechat_state')?.value;
    //   if (state !== savedState) {
    //     return NextResponse.json({ error: 'state 验证失败' }, { status: 400 });
    //   }
    // }

    // 通过 code 获取 access_token
    const tokenUrl = new URL('https://api.weixin.qq.com/sns/oauth2/access_token');
    tokenUrl.searchParams.set('appid', appId);
    tokenUrl.searchParams.set('secret', appSecret);
    tokenUrl.searchParams.set('code', code);
    tokenUrl.searchParams.set('grant_type', 'authorization_code');

    const tokenResponse = await fetch(tokenUrl.toString());
    const tokenData = await tokenResponse.json();

    if (tokenData.errcode) {
      console.error('WeChat token error:', tokenData);
      return NextResponse.json({
        error: '微信授权失败',
        details: tokenData.errmsg
      }, { status: 400 });
    }

    const { openid, unionid, access_token } = tokenData;

    // 获取用户信息
    const userInfoUrl = new URL('https://api.weixin.qq.com/sns/userinfo');
    userInfoUrl.searchParams.set('access_token', access_token);
    userInfoUrl.searchParams.set('openid', openid);

    const userResponse = await fetch(userInfoUrl.toString());
    const userInfo = await userResponse.json();

    const supabase = getSupabaseClient();

    // 查询或创建用户
    let { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('wechat_openid', openid)
      .maybeSingle();

    if (error) throw new Error(`查询用户失败: ${error.message}`);

    // 如果没有绑定 openid，尝试通过 unionid 查找
    if (!user && unionid) {
      const { data: unionUser } = await supabase
        .from('users')
        .select('*')
        .eq('wechat_unionid', unionid)
        .maybeSingle();

      if (unionUser) {
        // 绑定 openid 到现有用户
        await supabase
          .from('users')
          .update({ wechat_openid: openid })
          .eq('id', unionUser.id);
        user = unionUser;
      }
    }

    // 如果还是没有用户，创建新用户
    if (!user) {
      const { data: newUser, error: createError } = await supabase
        .from('users')
        .insert({
          wechat_openid: openid,
          wechat_unionid: unionid || null,
          nickname: userInfo.nickname || `微信用户${openid.slice(-4)}`,
          avatar_url: userInfo.headimgurl || null,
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
          is_verified: user.is_verified,
          created_at: user.created_at,
        },
        token,
      }
    });

  } catch (error) {
    console.error('WeChat callback error:', error);
    return NextResponse.json(
      { error: '微信登录失败' },
      { status: 500 }
    );
  }
}
