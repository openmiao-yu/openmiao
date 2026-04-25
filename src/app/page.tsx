import type { Metadata } from 'next';
import { ChatInterface } from '@/components/chat/ChatInterface';

export const metadata: Metadata = {
  title: '喵仟仟-专业培训助手',
  description: '基于知识库的智能培训问答平台，为您提供专业的培训课程咨询和解答服务',
};

export default function Home() {
  return <ChatInterface />;
}
