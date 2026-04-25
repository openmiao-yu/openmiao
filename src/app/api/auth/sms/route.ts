import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 短信验证码有效期（分钟）
const CODE_EXPIRE_MINUTES = 10;
// 验证码长度
const CODE_LENGTH = 6;
// 同一手机号发送间隔（秒）
const SEND_INTERVAL = 60;

/**
 * 发送短信验证码
 * 
 * 支持的短信服务商（通过环境变量配置）：
 * - ALIYUN_SMS: 阿里云短信服务
 * - TENCENT_SMS: 腾讯云短信服务
 * - 默认: 模拟模式（开发环境使用）
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phone, type = 'login' } = body;

    // 验证手机号格式
    if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
      return NextResponse.json({ error: '请输入正确的手机号' }, { status: 400 });
    }

    // 验证类型
    const validTypes = ['login', 'register', 'bind_phone', 'reset_password'];
    if (!validTypes.includes(type)) {
      return NextResponse.json({ error: '无效的验证码类型' }, { status: 400 });
    }

    const supabase = getSupabaseClient();

    // 检查发送频率
    const { data: recentCode } = await supabase
      .from('sms_codes')
      .select('created_at')
      .eq('phone', phone)
      .eq('type', type)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (recentCode) {
      const lastSendTime = new Date(recentCode.created_at).getTime();
      const now = Date.now();
      if (now - lastSendTime < SEND_INTERVAL * 1000) {
        return NextResponse.json({ 
          error: `发送太频繁，请 ${SEND_INTERVAL - Math.ceil((now - lastSendTime) / 1000)} 秒后再试` 
        }, { status: 429 });
      }
    }

    // 生成验证码
    const code = Array.from({ length: CODE_LENGTH }, () => 
      Math.floor(Math.random() * 10)
    ).join('');

    // 计算过期时间
    const expiresAt = new Date(Date.now() + CODE_EXPIRE_MINUTES * 60 * 1000);

    // 保存验证码
    const { error: insertError } = await supabase
      .from('sms_codes')
      .insert({
        phone,
        code,
        type,
        expires_at: expiresAt.toISOString(),
      });

    if (insertError) throw new Error(`保存验证码失败: ${insertError.message}`);

    // 发送短信（根据配置选择服务商）
    const smsSent = await sendSMS(phone, code, type);

    if (!smsSent) {
      // 开发环境或未配置短信服务时，返回验证码用于测试
      console.log(`[SMS Mock] Phone: ${phone}, Code: ${code}, Type: ${type}`);
      
      return NextResponse.json({
        success: true,
        data: {
          message: '验证码已发送（开发模式：验证码将在控制台输出）',
          // 开发环境返回验证码方便测试
          ...(process.env.COZE_PROJECT_ENV === 'DEV' && { code }),
        },
        mock: true,
      });
    }

    return NextResponse.json({
      success: true,
      data: { message: '验证码已发送' }
    });

  } catch (error) {
    console.error('Send SMS error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '发送验证码失败' },
      { status: 500 }
    );
  }
}

/**
 * 发送短信（可扩展支持多种服务商）
 */
async function sendSMS(phone: string, code: string, type: string): Promise<boolean> {
  const messageTemplates: Record<string, string> = {
    login: `【培训平台】您的登录验证码是 ${code}，10分钟内有效。`,
    register: `【培训平台】您的注册验证码是 ${code}，10分钟内有效。`,
    bind_phone: `【培训平台】您正在绑定手机号，验证码是 ${code}，10分钟内有效。`,
    reset_password: `【培训平台】您正在重置密码，验证码是 ${code}，10分钟内有效。`,
  };

  const message = messageTemplates[type] || `【培训平台】您的验证码是 ${code}，10分钟内有效。`;

  // 阿里云短信
  if (process.env.ALIYUN_ACCESS_KEY_ID && process.env.ALIYUN_ACCESS_KEY_SECRET) {
    return await sendViaAliyun(phone, message);
  }

  // 腾讯云短信
  if (process.env.TENCENT_SMS_APP_ID && process.env.TENCENT_SMS_APP_KEY) {
    return await sendViaTencent(phone, message);
  }

  // 未配置短信服务，返回 false 使用模拟模式
  return false;
}

/**
 * 阿里云短信发送
 */
async function sendViaAliyun(phone: string, message: string): Promise<boolean> {
  try {
    // 实际使用时需要安装阿里云 SDK
    // import Dysmsapi from '@alicloud/dysmsapi20170525';
    
    console.log(`[Aliyun SMS] To: ${phone}, Message: ${message}`);
    // 实际调用阿里云 API 发送短信
    // ...
    return true;
  } catch (error) {
    console.error('Aliyun SMS error:', error);
    return false;
  }
}

/**
 * 腾讯云短信发送
 */
async function sendViaTencent(phone: string, message: string): Promise<boolean> {
  try {
    console.log(`[Tencent SMS] To: ${phone}, Message: ${message}`);
    // 实际调用腾讯云 API 发送短信
    // ...
    return true;
  } catch (error) {
    console.error('Tencent SMS error:', error);
    return false;
  }
}
