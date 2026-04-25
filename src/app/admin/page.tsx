import type { Metadata } from 'next';
import { AdminDashboard } from '@/components/admin/AdminDashboard';

export const metadata: Metadata = {
  title: '管理后台 - 喵仟仟培训助手',
  description: '管理培训行业智能问答平台',
};

export default function AdminPage() {
  return <AdminDashboard />;
}
