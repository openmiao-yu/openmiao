'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { MessageSquare, Sparkles, BookOpen, Clock, ChevronRight, Zap, Shield, Users, Loader2 } from 'lucide-react';
import Link from 'next/link';

const EXAMPLE_QUESTIONS = [
  { icon: BookOpen, text: '新员工入职培训包含哪些内容？', category: '培训课程' },
  { icon: Zap, text: '如何快速提升团队协作效率？', category: '技能提升' },
  { icon: Users, text: '管理层培训有哪些必修课程？', category: '管理发展' },
  { icon: Shield, text: '公司有哪些安全培训要求？', category: '安全合规' },
];

const FEATURES = [
  {
    icon: MessageSquare,
    title: '智能问答',
    description: '基于知识库的精准解答，随时随地获取培训信息',
  },
  {
    icon: BookOpen,
    title: '知识库管理',
    description: '完善的培训资料库，涵盖各类课程和操作指南',
  },
  {
    icon: Clock,
    title: '7x24 服务',
    description: '全天候在线，随时解答您的培训相关问题',
  },
];

export function HomePage() {
  const router = useRouter();
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSearch = async () => {
    if (!inputValue.trim() || isLoading) return;
    setIsLoading(true);
    router.push(`/?q=${encodeURIComponent(inputValue.trim())}`);
  };

  const handleExampleClick = (question: string) => {
    setInputValue(question);
    setIsLoading(true);
    router.push(`/?q=${encodeURIComponent(question)}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <img src="/miaologo.png" alt="喵仟仟" className="h-10 w-10 object-contain" />
              <span className="text-xl font-bold text-gray-900">喵仟仟</span>
            </div>

            {/* 导航链接 */}
            <nav className="hidden md:flex items-center gap-6">
              <Link href="/" className="text-sm font-medium text-gray-600 hover:text-gray-900">
                首页
              </Link>
              <Link href="/#features" className="text-sm font-medium text-gray-600 hover:text-gray-900">
                功能介绍
              </Link>
              <Link href="/chat" className="text-sm font-medium text-gray-600 hover:text-gray-900">
                开始对话
              </Link>
            </nav>

            {/* 登录按钮 */}
            <div className="flex items-center gap-3">
              <Link href="/auth">
                <Button variant="ghost" size="sm">
                  登录 / 注册
                </Button>
              </Link>
              <Link href="/admin">
                <Button size="sm" className="bg-blue-500 hover:bg-blue-600">
                  管理后台
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* 主内容区 */}
      <main className="flex flex-col items-center">
        {/* Hero 区域 */}
        <section className="w-full py-16 md:py-24 flex flex-col items-center">
          {/* Logo 和标题 */}
          <div className="flex flex-col items-center mb-8">
            <img src="/miaologo.png" alt="喵仟仟" className="h-24 w-24 mb-6" />
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
              喵仟仟-专业培训助手
            </h1>
            <p className="text-lg text-gray-500 text-center max-w-md">
              基于知识库的智能问答平台，为您提供专业的培训课程咨询和解答服务
            </p>
          </div>

          {/* 搜索框 */}
          <div className="w-full max-w-2xl px-4 mb-8">
            <div className="relative">
              <input
                type="text"
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                placeholder="输入您想了解的培训问题..."
                className="w-full h-14 pl-6 pr-14 rounded-full border border-gray-200 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder:text-gray-400"
              />
              <Button
                onClick={handleSearch}
                disabled={isLoading || !inputValue.trim()}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Sparkles className="w-5 h-5" />
                )}
              </Button>
            </div>
          </div>

          {/* 示例问题 */}
          <div className="w-full max-w-3xl px-4">
            <p className="text-sm text-gray-500 mb-4 text-center">试试这样问：</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {EXAMPLE_QUESTIONS.map((q, i) => (
                <button
                  key={i}
                  onClick={() => handleExampleClick(q.text)}
                  disabled={isLoading}
                  className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50 transition-all text-left group"
                >
                  <div className="p-2 rounded-lg bg-gray-50 group-hover:bg-blue-100">
                    <q.icon className="w-4 h-4 text-gray-500 group-hover:text-blue-500" />
                  </div>
                  <span className="flex-1 text-sm text-gray-700 group-hover:text-gray-900">
                    {q.text}
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-500" />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 功能介绍 */}
        <section id="features" className="w-full py-16 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-center text-gray-900 mb-12">
              为什么选择喵仟仟
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {FEATURES.map((f, i) => (
                <Card key={i} className="border-0 shadow-sm">
                  <CardContent className="pt-6 text-center">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-50 mb-4">
                      <f.icon className="w-7 h-7 text-blue-500" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">{f.title}</h3>
                    <p className="text-gray-500 text-sm">{f.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 开始使用 */}
        <section className="w-full py-16 bg-gradient-to-r from-blue-500 to-blue-600">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
              准备好开始了吗？
            </h2>
            <p className="text-blue-100 mb-8">
              立即体验智能培训问答，让学习更高效
            </p>
            <Link href="/chat">
              <Button size="lg" className="bg-white text-blue-600 hover:bg-blue-50 font-semibold px-8">
                立即开始对话
                <ChevronRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
          </div>
        </section>

        {/* 页脚 */}
        <footer className="w-full py-8 border-t border-gray-200">
          <div className="max-w-6xl mx-auto px-4 text-center text-sm text-gray-500">
            <p>&copy; 2024 喵仟仟-专业培训助手. All rights reserved.</p>
          </div>
        </footer>
      </main>
    </div>
  );
}
