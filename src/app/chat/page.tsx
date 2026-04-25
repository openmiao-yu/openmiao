import type { Metadata } from 'next';
import { ChatInterface } from '@/components/chat/ChatInterface';

export const metadata: Metadata = {
  title: '开始对话 - 喵仟仟',
  description: '与喵仟仟智能助手对话，获取培训相关问题的解答',
};

export default function ChatPage() {
  return <ChatInterface />;
}
