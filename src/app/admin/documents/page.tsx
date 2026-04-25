import type { Metadata } from 'next';
import { KnowledgeBaseAdmin } from '@/components/admin/KnowledgeBaseAdmin';

export const metadata: Metadata = {
  title: '知识库管理 - 管理后台',
  description: '管理培训知识库文档',
};

export default function DocumentsAdminPage() {
  return <KnowledgeBaseAdmin />;
}
