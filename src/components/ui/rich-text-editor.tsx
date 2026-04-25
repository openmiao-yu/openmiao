'use client';

import { cn } from '@/lib/utils';

// 富文本编辑器 Props
interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

// 富文本编辑器组件 - 使用普通文本框
export function RichTextEditorComponent({
  value,
  onChange,
  placeholder = '请输入内容...',
  className = '',
}: RichTextEditorProps) {
  return (
    <div className={cn('rich-text-editor', className)}>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full min-h-[250px] p-4 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y text-sm"
      />
    </div>
  );
}

// 预览组件 - 用于显示格式化后的内容
interface RichTextPreviewProps {
  content: string;
  className?: string;
}

// 将 HTML 转换为纯文本
function htmlToText(html: string): string {
  if (!html) return '';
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
      <pre className="whitespace-pre-wrap text-sm text-gray-700">
        {plainText || '请输入提示词内容...'}
      </pre>
    </div>
  );
}
