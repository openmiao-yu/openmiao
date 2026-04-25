import type { Metadata } from 'next';
import { KnowledgeBaseAdmin } from '@/components/admin/KnowledgeBaseAdmin';

export const metadata: Metadata = {
  title: '知识库管理后台 - 培训行业智能问答平台',
  description: '管理培训行业知识库文档',
};

export default function AdminPage() {
  return <KnowledgeBaseAdmin />;
}
