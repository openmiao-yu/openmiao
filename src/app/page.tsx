import type { Metadata } from 'next';
import { ChatInterface } from '@/components/chat/ChatInterface';

export const metadata: Metadata = {
  title: '培训行业智能问答平台',
  description: '基于知识库的智能客服系统，为您提供专业的培训行业问答服务',
};

export default function Home() {
  return <ChatInterface />;
}
