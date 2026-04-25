'use client';

import { cn } from '@/lib/utils';

// 预览组件 - 用于显示格式化后的内容
interface RichTextPreviewProps {
  content: string;
  className?: string;
}

export function RichTextPreview({ content, className = '' }: RichTextPreviewProps) {
  return (
    <div 
      className={cn('rich-text-preview', className)}
      style={{
        fontSize: '0.875rem',
        lineHeight: '1.5',
        color: '#374151'
      }}
    >
      <style jsx global>{`
        .rich-text-preview h1 { font-size: 1.5rem; font-weight: 700; margin-bottom: 0.5rem; }
        .rich-text-preview h2 { font-size: 1.25rem; font-weight: 600; margin-bottom: 0.5rem; }
        .rich-text-preview h3 { font-size: 1.125rem; font-weight: 600; margin-bottom: 0.5rem; }
        .rich-text-preview p { margin-bottom: 0.5rem; }
        .rich-text-preview ul, .rich-text-preview ol { margin-left: 1.5rem; margin-bottom: 0.5rem; }
        .rich-text-preview li { margin-bottom: 0.25rem; }
        .rich-text-preview strong { font-weight: 600; }
        .rich-text-preview em { font-style: italic; }
        .rich-text-preview u { text-decoration: underline; }
        .rich-text-preview s { text-decoration: line-through; }
      `}</style>
      <div dangerouslySetInnerHTML={{ __html: content }} />
    </div>
  );
}
