'use client';

import { cn } from '@/lib/utils';

// 预览组件 - 用于显示格式化后的内容
interface RichTextPreviewProps {
  content: string;
  className?: string;
}

// 将 HTML 转换为纯文本
function htmlToText(html: string): string {
  if (!html) return '';
  // 移除 HTML 标签
  const text = html
    .replace(/<h1[^>]*>/gi, '\n## ')
    .replace(/<\/h1>/gi, '\n')
    .replace(/<h2[^>]*>/gi, '\n### ')
    .replace(/<\/h2>/gi, '\n')
    .replace(/<h3[^>]*>/gi, '\n#### ')
    .replace(/<\/h3>/gi, '\n')
    .replace(/<p[^>]*>/gi, '')
    .replace(/<\/p>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .trim();
  return text;
}

export function RichTextPreview({ content, className = '' }: RichTextPreviewProps) {
  const plainText = htmlToText(content);
  
  return (
    <div className={cn('rich-text-preview', className)}>
      <pre className="whitespace-pre-wrap text-sm text-gray-700 font-mime">
        {plainText || '请输入提示词内容...'}
      </pre>
    </div>
  );
}
