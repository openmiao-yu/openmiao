'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Loader2, Mail, Phone, Lock, User, MessageSquare, Users, ArrowLeft } from 'lucide-react';

interface User {
  id: number;
  email: string | null;
  phone: string | null;
  nickname: string | null;
  avatar_url: string | null;
  member_type: string;
  is_verified: boolean;
}

export default function AuthPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // 登录表单
  const [loginType, setLoginType] = useState<'password' | 'sms'>('password');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginCode, setLoginCode] = useState('');

  // 注册表单
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPhone, setRegisterPhone] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerNickname, setRegisterNickname] = useState('');
  const [registerCode, setRegisterCode] = useState('');

  // 短信相关
  const [sendCodeLoading, setSendCodeLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [codeTip, setCodeTip] = useState('');

  // 检查是否已登录
  useEffect(() => {
    checkLoginStatus();
  }, []);

  const checkLoginStatus = async () => {
    try {
      const res = await fetch('/api/auth/user');
      const data = await res.json();
      // 检查 success 和 user 字段
      if (data.success && data.user) {
        router.push('/');
      }
    } catch (e) {
      // 未登录，静默处理
    }
  };

  // 发送验证码
  const sendCode = async (phone: string, type: 'login' | 'register') => {
    if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
      setError('请输入正确的手机号');
      return;
    }

    try {
      setSendCodeLoading(true);
      setError('');
      const res = await fetch('/api/auth/sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, type }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || '发送失败');
        return;
      }

      setCountdown(60);
      setCodeTip(data.mock ? `验证码: ${data.data.code}` : '验证码已发送');
      const timer = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (e) {
      setError('网络错误');
    } finally {
      setSendCodeLoading(false);
    }
  };

  // 密码登录
  const handlePasswordLogin = async () => {
    if (!loginEmail && !loginPhone) {
      setError('请输入邮箱或手机号');
      return;
    }
    if (!loginPassword) {
      setError('请输入密码');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail || undefined,
          phone: loginPhone || undefined,
          password: loginPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || '登录失败');
        return;
      }

      router.push('/');
      router.refresh();
    } catch (e) {
      setError('网络错误');
    } finally {
      setLoading(false);
    }
  };

  // 短信登录
  const handleSmsLogin = async () => {
    if (!loginPhone || !/^1[3-9]\d{9}$/.test(loginPhone)) {
      setError('请输入正确的手机号');
      return;
    }
    if (!loginCode) {
      setError('请输入验证码');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const res = await fetch('/api/auth/sms-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: loginPhone, code: loginCode }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || '登录失败');
        return;
      }

      router.push('/');
      router.refresh();
    } catch (e) {
      setError('网络错误');
    } finally {
      setLoading(false);
    }
  };

  // 注册
  const handleRegister = async () => {
    if (!registerEmail && !registerPhone) {
      setError('邮箱或手机号至少填写一个');
      return;
    }
    if (!registerPassword) {
      setError('请设置密码');
      return;
    }
    if (registerPhone && !registerCode) {
      setError('手机号注册需要验证码');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: registerEmail || undefined,
          phone: registerPhone || undefined,
          password: registerPassword,
          nickname: registerNickname || undefined,
          code: registerCode || undefined,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || '注册失败');
        return;
      }

      router.push('/');
      router.refresh();
    } catch (e) {
      setError('网络错误');
    } finally {
      setLoading(false);
    }
  };

  // 微信登录
  const handleWechatLogin = async () => {
    try {
      setError('');
      const res = await fetch('/api/auth/wechat');
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || '微信登录未配置');
        return;
      }

      // 跳转到微信授权页面
      window.location.href = data.data.auth_url;
    } catch (e) {
      setError('网络错误');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* 返回按钮 */}
        <Link href="/" className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-4 h-4 mr-2" />
          返回首页
        </Link>

        <Card className="shadow-xl">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-2xl">欢迎登录</CardTitle>
            <CardDescription>培训行业智能问答平台</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login">登录</TabsTrigger>
                <TabsTrigger value="register">注册</TabsTrigger>
              </TabsList>

              {/* 登录 */}
              <TabsContent value="login" className="space-y-4">
                {/* 登录方式切换 */}
                <div className="flex gap-2 mb-4">
                  <Button
                    variant={loginType === 'password' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLoginType('password')}
                    className="flex-1"
                  >
                    <Lock className="w-4 h-4 mr-2" />
                    密码登录
                  </Button>
                  <Button
                    variant={loginType === 'sms' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLoginType('sms')}
                    className="flex-1"
                  >
                    <MessageSquare className="w-4 h-4 mr-2" />
                    短信登录
                  </Button>
                </div>

                {error && (
                  <div className="text-red-500 text-sm text-center p-2 bg-red-50 rounded">
                    {error}
                  </div>
                )}

                {loginType === 'password' ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                          type="text"
                          placeholder="邮箱或手机号"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                          type="password"
                          placeholder="密码"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    <Button className="w-full" onClick={handlePasswordLogin} disabled={loading}>
                      {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      登录
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                          type="tel"
                          placeholder="手机号"
                          value={loginPhone}
                          onChange={(e) => setLoginPhone(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <MessageSquare className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <Input
                            type="text"
                            placeholder="验证码"
                            value={loginCode}
                            onChange={(e) => setLoginCode(e.target.value)}
                            className="pl-10"
                          />
                        </div>
                        <Button
                          variant="outline"
                          onClick={() => sendCode(loginPhone, 'login')}
                          disabled={countdown > 0 || sendCodeLoading}
                          className="whitespace-nowrap"
                        >
                          {countdown > 0 ? `${countdown}s` : '获取验证码'}
                        </Button>
                      </div>
                      {codeTip && (
                        <p className="text-xs text-green-600">{codeTip}</p>
                      )}
                    </div>
                    <Button className="w-full" onClick={handleSmsLogin} disabled={loading}>
                      {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      登录
                    </Button>
                  </div>
                )}

                {/* 微信登录 */}
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-gray-500">其他登录方式</span>
                  </div>
                </div>
                <Button variant="outline" className="w-full" onClick={handleWechatLogin}>
                  <span className="w-4 h-4 mr-2 flex items-center justify-center bg-green-500 text-white rounded text-xs font-bold">微</span>
                  微信登录
                </Button>
              </TabsContent>

              {/* 注册 */}
              <TabsContent value="register" className="space-y-4">
                {error && (
                  <div className="text-red-500 text-sm text-center p-2 bg-red-50 rounded">
                    {error}
                  </div>
                )}

                <div className="space-y-2">
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      type="email"
                      placeholder="邮箱（选填）"
                      value={registerEmail}
                      onChange={(e) => setRegisterEmail(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        type="tel"
                        placeholder="手机号（选填）"
                        value={registerPhone}
                        onChange={(e) => setRegisterPhone(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => sendCode(registerPhone, 'register')}
                      disabled={countdown > 0 || sendCodeLoading}
                      className="whitespace-nowrap"
                    >
                      {countdown > 0 ? `${countdown}s` : '验证码'}
                    </Button>
                  </div>
                  {codeTip && (
                    <p className="text-xs text-green-600">{codeTip}</p>
                  )}
                </div>

                {registerPhone && (
                  <div className="space-y-2">
                    <div className="relative">
                      <MessageSquare className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        type="text"
                        placeholder="手机验证码"
                        value={registerCode}
                        onChange={(e) => setRegisterCode(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      type="password"
                      placeholder="设置密码"
                      value={registerPassword}
                      onChange={(e) => setRegisterPassword(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      type="text"
                      placeholder="昵称（选填）"
                      value={registerNickname}
                      onChange={(e) => setRegisterNickname(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <Button className="w-full" onClick={handleRegister} disabled={loading}>
                  {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  注册
                </Button>

                <p className="text-xs text-gray-500 text-center">
                  注册即表示同意《用户协议》和《隐私政策》
                </p>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* 会员说明 */}
        <Card className="mt-4 bg-white/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline">会员权益</Badge>
            </div>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>基础会员：免费使用问答功能</li>
              <li>高级会员：更多次数、优先响应</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
