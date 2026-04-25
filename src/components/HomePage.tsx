'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Plus, MessageSquare, Send, Menu, ChevronDown, Loader2, User, Settings, Search, BookOpen, Users, FilePlus } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface Conversation {
  session_id: string;
  title: string;
  created_at: string;
}

const QUICK_ACTIONS = [
  { icon: Search, label: '找公开课', action: '搜索公开培训课程' },
  { icon: Users, label: '找专家', action: '查找培训专家讲师' },
  { icon: FilePlus, label: '课程入库', action: '申请加入课程' },
];

function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

export function HomePage() {
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentSession, setCurrentSession] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [userName] = useState('游客用户');
  const [isLoggedIn] = useState(false);

  // 加载会话列表
  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      const res = await fetch('/api/conversations', { method: 'POST' });
      const data = await res.json();
      if (data.data) {
        setConversations(data.data);
      }
    } catch (error) {
      console.error('Failed to load conversations:', error);
    }
  };

  const loadMessages = async (sessionId: string) => {
    setCurrentSession(sessionId);
    router.push(`/chat?session=${sessionId}`);
  };

  const startNewChat = () => {
    setCurrentSession(null);
    router.push('/chat');
  };

  const handleSearch = () => {
    if (!inputValue.trim() || isLoading) return;
    setIsLoading(true);
    router.push(`/chat?q=${encodeURIComponent(inputValue.trim())}`);
  };

  const handleQuickAction = (action: string) => {
    setInputValue(action);
    setIsLoading(true);
    router.push(`/chat?q=${encodeURIComponent(action)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSearch();
    }
  };

  return (
    <div className="flex h-screen bg-white">
      {/* 左侧侧边栏 */}
      <div className={cn(
        "flex flex-col bg-gray-50 border-r border-gray-200 transition-all duration-300",
        isSidebarOpen ? "w-64" : "w-0 overflow-hidden"
      )}>
        {/* Logo 区域 */}
        <div className="p-4 border-b border-gray-200 bg-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img src="/miaologo.png" alt="喵仟仟" className="h-8 w-8 object-contain" />
              <span className="font-bold text-gray-900">喵仟仟</span>
            </div>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setIsSidebarOpen(false)}>
              <Menu className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* 新建对话按钮 */}
        <div className="p-3">
          <Button 
            onClick={startNewChat} 
            variant="outline" 
            className="w-full justify-start text-gray-600 border-gray-300"
          >
            <Plus className="w-4 h-4 mr-2" />
            新建对话
          </Button>
        </div>

        {/* 对话历史列表 */}
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {conversations.map(conv => (
              <div
                key={conv.session_id}
                onClick={() => loadMessages(conv.session_id)}
                className={cn(
                  "flex items-center gap-2 p-3 rounded-lg cursor-pointer transition-colors",
                  currentSession === conv.session_id
                    ? "bg-gray-200 text-gray-900"
                    : "hover:bg-gray-100 text-gray-600"
                )}
              >
                <MessageSquare className="w-4 h-4 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{conv.title}</p>
                  <p className="text-xs text-gray-400">{formatDate(conv.created_at)}</p>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        {/* 用户信息区域 */}
        <div className="p-3 border-t border-gray-200">
          <div className="flex items-center gap-3 p-2 bg-gray-100 rounded-lg">
            <Avatar className="w-9 h-9">
              <AvatarFallback className="bg-gradient-to-br from-cyan-400 to-teal-500 text-white text-sm">
                <User className="w-4 h-4" />
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{userName}</p>
            </div>
            <Button variant="ghost" size="icon" className="h-6 w-6">
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </Button>
          </div>
        </div>
      </div>

      {/* 收起侧边栏按钮 */}
      {!isSidebarOpen && (
        <Button 
          variant="ghost" 
          size="icon" 
          className="fixed left-2 top-4 z-10 bg-white shadow-md"
          onClick={() => setIsSidebarOpen(true)}
        >
          <Menu className="w-5 h-5" />
        </Button>
      )}

      {/* 右侧主内容区 */}
      <div className="flex-1 flex flex-col">
        {/* 顶部导航 */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex-1" />
          <div className="flex items-center gap-6">
            <Link href="/auth" className="text-sm text-gray-600 hover:text-gray-900">
              注册
            </Link>
            <Link href="/auth" className="text-sm text-gray-600 hover:text-gray-900">
              登录
            </Link>
          </div>
        </header>

        {/* 主内容 */}
        <main className="flex-1 flex flex-col items-center justify-center px-6">
          {/* 品牌标识 */}
          <div className="flex flex-col items-center mb-8">
            <img src="/cat-hero.jpg" alt="喵仟仟" className="h-32 mb-4 object-contain" />
            <img src="/miaologo.png" alt="Logo" className="h-12 mb-3 object-contain" />
            <h1 className="text-2xl font-bold text-gray-900 mb-1">喵仟仟</h1>
            <p className="text-sm text-gray-400">www.OpenMiao.com</p>
          </div>

          {/* 标语 */}
          <h2 className="text-xl font-bold text-gray-900 mb-8 text-center">
            汇聚全国好课，培训好助手！
          </h2>

          {/* 输入框区域 */}
          <div className="w-full max-w-2xl mb-4">
            <div className="relative flex items-center">
              <Input
                type="text"
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="向喵仟仟提问"
                className="h-14 pr-24 rounded-full border-gray-300 focus:border-gray-400 focus:ring-gray-200 text-base"
              />
              <Button
                onClick={handleSearch}
                disabled={isLoading || !inputValue.trim()}
                className="absolute right-1 h-11 w-11 rounded-full bg-gray-200 hover:bg-gray-300 text-gray-600"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </Button>
            </div>
          </div>

          {/* 快捷功能按钮 */}
          <div className="flex items-center gap-4 mb-16">
            {QUICK_ACTIONS.map((action, i) => (
              <Button
                key={i}
                variant="outline"
                onClick={() => handleQuickAction(action.action)}
                className="flex items-center gap-2 px-4 py-2 rounded-full border-gray-200 text-gray-500 hover:bg-gray-50"
              >
                <action.icon className="w-4 h-4" />
                <span className="text-sm">{action.label}</span>
              </Button>
            ))}
          </div>
        </main>

        {/* 底部备案信息 */}
        <footer className="px-6 py-4 border-t border-gray-100 text-center">
          <p className="text-sm text-gray-400">沪ICP备2024050034号-6</p>
        </footer>
      </div>
    </div>
  );
}
