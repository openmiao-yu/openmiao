'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Plus, Trash2, Send, Bot, User, Loader2, MessageSquare, Settings, Copy, Check, Settings2, Home } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { MarkdownPreview } from '@/components/ui/markdown-editor';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at?: string;
}

interface Conversation {
  session_id: string;
  title: string;
  messages?: Message[];
}

export function ChatInterface() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentSession, setCurrentSession] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 确保客户端渲染后才显示动态内容
  useEffect(() => {
    setMounted(true);
  }, []);

  // 获取用户信息
  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch('/api/auth/user');
        const data = await res.json();
        if (data.success && data.user) {
          setUser(data.user);
        }
      } catch (e) {
        // 未登录
      }
    }
    fetchUser();
  }, []);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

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

  // 加载历史消息
  const loadMessages = async (sessionId: string) => {
    try {
      const res = await fetch(`/api/conversations?session_id=${sessionId}`);
      const data = await res.json();
      if (data.data) {
        setMessages(data.data.messages || []);
        setCurrentSession(sessionId);
      }
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  // 开始新对话
  const startNewChat = () => {
    setCurrentSession(null);
    setMessages([]);
    setInput('');
  };

  // 删除对话
  const deleteConversation = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await fetch(`/api/conversations?session_id=${sessionId}`, { method: 'DELETE' });
      setConversations(prev => prev.filter(c => c.session_id !== sessionId));
      if (currentSession === sessionId) {
        startNewChat();
      }
    } catch (error) {
      console.error('Failed to delete conversation:', error);
    }
  };

  // 发送消息
  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setIsLoading(true);

    // 立即显示用户消息
    const tempUserMsg: Message = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: userMessage,
      created_at: new Date().toISOString()
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          session_id: currentSession
        })
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      // 获取新的 session_id
      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body');

      let assistantContent = '';
      let newSessionId = currentSession;
      const assistantMsgId = `assistant-${Date.now()}`;

      // 添加空的助手消息
      setMessages(prev => [...prev, {
        id: assistantMsgId,
        role: 'assistant',
        content: ''
      }]);

      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              // 获取新的 session_id
              const convRes = await fetch('/api/conversations', { method: 'POST' });
              const convData = await convRes.json();
              if (convData.data && convData.data.length > 0) {
                newSessionId = convData.data[0].session_id;
                
                // 检查是否是新建的对话
                if (!currentSession && convData.data[0].session_id) {
                  setCurrentSession(convData.data[0].session_id);
                  setConversations(prev => [convData.data[0], ...prev]);
                }
              }
              continue;
            }

            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                assistantContent += parsed.content;
                setMessages(prev => prev.map(msg =>
                  msg.id === assistantMsgId
                    ? { ...msg, content: assistantContent }
                    : msg
                ));
              }
            } catch (e) {
              // 忽略解析错误
            }
          }
        }
      }

    } catch (error) {
      console.error('Failed to send message:', error);
      // 移除临时用户消息
      setMessages(prev => prev.filter(m => m.id !== tempUserMsg.id));
    } finally {
      setIsLoading(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* 侧边栏 */}
      <div className={cn(
        "w-72 bg-white border-r border-gray-200 flex flex-col transition-all duration-300 h-full",
        !isSidebarOpen && "w-0 overflow-hidden"
      )}>
        {/* 侧边栏内容区域 - 固定高度只占一屏 */}
        <div className="flex flex-col h-full">
          <div className="p-4 border-b border-gray-200 flex-shrink-0">
            <Button onClick={startNewChat} className="w-full" size="sm">
              <Plus className="w-4 h-4 mr-2" />
              新建对话
            </Button>
          </div>

          {/* 会话列表 - 只占一屏高度，可滚动 */}
          <div className="flex-1 overflow-y-auto min-h-0">
            <div className="p-2 space-y-1">
              <div className="text-xs font-medium text-gray-400 uppercase px-3 py-2 sticky top-0 bg-white z-10">
                历史记录
              </div>
              {conversations.length === 0 ? (
                <div className="text-sm text-gray-400 text-center py-8">
                  暂无历史对话
                </div>
              ) : (
                conversations.map(conv => (
                  <div
                    key={conv.session_id}
                    onClick={() => loadMessages(conv.session_id)}
                    className={cn(
                      "group relative flex items-center gap-2 p-3 rounded-lg cursor-pointer transition-colors",
                      currentSession === conv.session_id
                        ? "bg-blue-50 text-blue-700"
                        : "hover:bg-gray-100"
                    )}
                  >
                    <MessageSquare className="w-4 h-4 flex-shrink-0" />
                    <span className="flex-1 truncate text-sm pr-8">{conv.title}</span>
                    {/* 删除按钮 - 始终显示但较淡 */}
                    <button
                      onClick={(e) => deleteConversation(conv.session_id, e)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md hover:bg-red-100 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-all"
                      title="删除对话"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* 侧边栏底部 - 用户信息 (hydration 后显示) */}
        <div className="border-t border-gray-200 p-3 flex-shrink-0">
          {!mounted ? (
            /* Hydration 前显示占位，避免闪烁 */
            <div className="animate-pulse">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-full bg-gray-200" />
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-20 mb-1" />
                  <div className="h-3 bg-gray-200 rounded w-12" />
                </div>
              </div>
              <div className="h-8 bg-gray-200 rounded" />
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400 to-teal-500 flex items-center justify-center text-white font-bold text-sm">
                  {user?.nickname?.charAt(0) || user?.email?.charAt(0) || 'N'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-700 truncate">
                    {user?.nickname || user?.email || '用户'}
                  </p>
                  <p className="text-xs text-gray-500">
                    {user?.member_type === 'vip' ? 'VIP会员' : user?.member_type === 'basic' ? '基础会员' : '免费用户'}
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" className="w-full" onClick={() => window.location.href = '/profile'}>
                <User className="w-4 h-4 mr-2" />
                用户会员管理
              </Button>
            </>
          )}
        </div>
      </div>

      {/* 主聊天区域 */}
      <div className="flex-1 flex flex-col">
        {/* 顶部栏 */}
        <div className="h-14 border-b border-gray-200 bg-white flex items-center px-4 gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          >
            <MessageSquare className="w-5 h-5" />
          </Button>
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <img src="/miaologo.png" alt="喵仟仟" className="h-8 w-8 object-contain" />
            <span className="font-semibold text-lg hidden sm:inline">喵仟仟</span>
          </Link>
          <div className="flex-1">
            <h1 className="font-medium text-gray-600 hidden md:block">专业培训助手</h1>
          </div>
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            <Bot className="w-3 h-3 mr-1" />
            AI 助手
          </Badge>
          <Button variant="ghost" size="icon" asChild>
            <Link href="/">
              <Home className="w-4 h-4" />
            </Link>
          </Button>
          {/* 用户入口 */}
          <Button variant="outline" size="sm" asChild>
            <Link href="/profile">
              <User className="w-4 h-4 mr-2" />
              个人中心
            </Link>
          </Button>
        </div>

        {/* 消息区域 */}
        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-full p-4">
            <div className="max-w-3xl mx-auto space-y-2">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-80 text-gray-500">
                  <Image
                    src="/brand-logo.png"
                    alt="喵仟仟"
                    width={200}
                    height={100}
                    className="mb-4 object-contain"
                    unoptimized
                  />
                  <h2 className="text-xl font-medium mb-2">欢迎使用喵仟仟</h2>
                  <p className="text-sm text-gray-400 text-center max-w-md">
                    我是您的专业培训助手，基于知识库为您提供精准的课程咨询和问答服务。
                    请在下方输入您的问题。
                  </p>
                </div>
              ) : (
                messages.map(msg => (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex gap-3 group",
                      msg.role === 'user' && "flex-row-reverse"
                    )}
                  >
                    <Avatar className="w-8 h-8 flex-shrink-0">
                      <AvatarFallback className={msg.role === 'user' ? "bg-blue-500 text-white" : "bg-green-500 text-white"}>
                        {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col max-w-[70%]">
                      <Card className={cn(
                        "relative rounded-xl",
                        msg.role === 'user' ? "bg-blue-500 text-white border-blue-500" : "bg-white border-gray-200"
                      )}>
                        <CardContent className="px-3 py-2">
                          {msg.role === 'assistant' && msg.content ? (
                            <div className="prose prose-sm max-w-none [&_strong]:font-bold [&_em]:italic [&_u]:underline [&_h1]:text-base [&_h2]:text-base [&_h3]:text-base [&_h1]:mt-2 [&_h2]:mt-2 [&_h3]:mt-2 [&_h1]:mb-1 [&_h2]:mb-1 [&_h3]:mb-1">
                              <MarkdownPreview content={msg.content} />
                            </div>
                          ) : (
                            <p className="whitespace-pre-wrap text-sm leading-relaxed">
                              {msg.content}
                              {String(msg.id).startsWith('assistant-') && !msg.content && <Loader2 className="w-4 h-4 animate-spin inline ml-2" />}
                            </p>
                          )}
                        </CardContent>
                        {/* 复制按钮 */}
                        {msg.content && (
                          <CopyButton text={msg.content} />
                        )}
                      </Card>
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>
        </div>

        {/* 输入区域 */}
        <div className="border-t border-gray-200 bg-white p-4">
          <div className="max-w-3xl mx-auto">
            <Card className="shadow-sm">
              <CardContent className="p-3">
                <div className="flex gap-2">
                  <Textarea
                    ref={textareaRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="请输入您的问题..."
                    className="min-h-[60px] max-h-[200px] resize-none border-0 focus-visible:ring-0 p-0"
                    disabled={isLoading}
                  />
                  <div className="flex flex-col gap-2">
                    <Button
                      onClick={sendMessage}
                      disabled={!input.trim() || isLoading}
                      size="icon"
                      className="h-[60px] w-[60px] flex-shrink-0"
                    >
                      {isLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Send className="w-5 h-5" />
                      )}
                    </Button>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <p className="text-xs text-gray-400">
                    按 Enter 发送，Shift + Enter 换行
                  </p>
                  {!user && (
                    <button
                      onClick={() => router.push('/auth')}
                      className="text-xs text-blue-500 hover:text-blue-600 flex items-center gap-1"
                    >
                      <span>微信扫码登录</span>
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

// 复制按钮组件
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-md hover:bg-black/10 text-inherit"
      title="复制内容"
    >
      {copied ? (
        <Check className="w-3.5 h-3.5" />
      ) : (
        <Copy className="w-3.5 h-3.5" />
      )}
    </button>
  );
}
