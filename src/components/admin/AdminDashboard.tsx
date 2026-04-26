'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BookOpen, Users, Settings, BarChart3, MessageSquare, Loader2, ArrowRight, Shield, GraduationCap, Database, AlertCircle } from 'lucide-react';

interface Counts {
  documents: number;
  users: number;
  conversations: number;
  courses: number;
}

interface UserInfo {
  id: number;
  role: string;
  nickname: string;
  email: string;
}

export function AdminDashboard() {
  const [counts, setCounts] = useState<Counts>({ documents: 0, users: 0, conversations: 0, courses: 0 });
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const router = useRouter();

  // 权限检查
  useEffect(() => {
    async function checkAuth() {
      // 默认跳过认证检查（便于开发测试）
      // 如需强制验证，请设置 NEXT_PUBLIC_REQUIRE_AUTH=true
      if (process.env.NEXT_PUBLIC_REQUIRE_AUTH !== 'true') {
        setAuthLoading(false);
        return;
      }

      try {
        const res = await fetch('/api/auth/user');
        const data = await res.json();
        
        if (!data.success || !data.user) {
          router.push('/auth');
          return;
        }

        // 检查是否是管理员或合伙人
        if (data.user.role !== 'admin' && data.user.role !== 'partner') {
          router.push('/profile');
          return;
        }

        setUser(data.user);
      } catch (e) {
        console.error('Auth check error:', e);
        router.push('/auth');
      } finally {
        setAuthLoading(false);
      }
    }
    checkAuth();
  }, [router]);

  useEffect(() => {
    async function loadCounts() {
      try {
        const [docsRes, usersRes, convRes, coursesRes] = await Promise.all([
          fetch('/api/documents'),
          fetch('/api/users'),
          fetch('/api/conversations'),
          fetch('/api/courses?pageSize=1'),
        ]);
        const docs = await docsRes.json();
        const users = await usersRes.json();
        const conv = await convRes.json();
        const courses = await coursesRes.json();
        setCounts({
          documents: docs.data?.length || 0,
          users: users.data?.length || 0,
          conversations: conv.data?.length || 0,
          courses: courses.data?.total || 0,
        });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadCounts();
  }, []);

  // 权限检查加载状态
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-500">验证权限中...</p>
        </div>
      </div>
    );
  }

  // 无权限
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">无权限访问</h2>
            <p className="text-gray-600 mb-4">您没有管理后台的访问权限</p>
            <Button onClick={() => router.push('/profile')}>
              返回个人中心
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const menuItems = [
    {
      title: '课程管理',
      description: '管理培训课程、导入导出',
      href: '/admin/courses',
      icon: GraduationCap,
      color: 'bg-cyan-500',
    },
    {
      title: '知识库管理',
      description: '管理培训文档、FAQ和操作指南',
      href: '/admin/documents',
      icon: BookOpen,
      color: 'bg-blue-500',
    },
    {
      title: '用户管理',
      description: '查看注册用户、会员管理',
      href: '/admin/users',
      icon: Users,
      color: 'bg-green-500',
    },
    {
      title: '提示词管理',
      description: '配置 AI 回答策略和模板',
      href: '/admin/prompts',
      icon: Settings,
      color: 'bg-purple-500',
    },
    {
      title: 'Token 统计',
      description: '查看 Token 消耗和使用趋势',
      href: '/admin/stats',
      icon: BarChart3,
      color: 'bg-orange-500',
    },
    {
      title: '数据备份',
      description: '导出/恢复数据，防止部署丢失',
      href: '/admin/backup',
      icon: Database,
      color: 'bg-red-500',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <MessageSquare className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-xl font-bold">管理后台</h1>
                <p className="text-sm text-gray-500">喵仟仟-专业培训助手</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/">
                <Button variant="outline" size="sm">
                  返回首页
                </Button>
              </Link>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Shield className="w-4 h-4" />
                <span>管理员</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 统计卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">课程总数</CardTitle>
              <GraduationCap className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              ) : (
                <div className="text-2xl font-bold">{counts.courses}</div>
              )}
              <p className="text-xs text-gray-500 mt-1">门课程</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">知识库文档</CardTitle>
              <BookOpen className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              ) : (
                <div className="text-2xl font-bold">{counts.documents}</div>
              )}
              <p className="text-xs text-gray-500 mt-1">篇文档已入库</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">注册用户</CardTitle>
              <Users className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              ) : (
                <div className="text-2xl font-bold">{counts.users}</div>
              )}
              <p className="text-xs text-gray-500 mt-1">位用户已注册</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">对话会话</CardTitle>
              <MessageSquare className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              ) : (
                <div className="text-2xl font-bold">{counts.conversations}</div>
              )}
              <p className="text-xs text-gray-500 mt-1">次对话已记录</p>
            </CardContent>
          </Card>
        </div>

        {/* 管理菜单 */}
        <h2 className="text-lg font-semibold mb-4">管理功能</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {menuItems.map(item => (
            <Link key={item.href} href={item.href}>
              <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className={cn('p-3 rounded-lg', item.color)}>
                    <item.icon className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-lg">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{item.description}</CardDescription>
                  <div className="flex items-center text-blue-600 text-sm mt-4">
                    进入管理 <ArrowRight className="w-4 h-4 ml-1" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

function cn(...classes: (string | undefined | false)[]) {
  return classes.filter(Boolean).join(' ');
}
