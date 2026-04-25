'use client';

import { RichTextPreview } from './RichTextPreview';
import dynamic from 'next/dynamic';

// 富文本编辑器 Props
interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

// 富文本编辑器组件 - 通过 dynamic 导入避免 SSR 问题
export const RichTextEditorComponent = dynamic<RichTextEditorProps>(
  () => import('./RichTextEditorInternal'),
  {
    ssr: false,
    loading: () => (
      <div className="h-[250px] bg-gray-100 animate-pulse rounded-md flex items-center justify-center border border-gray-200">
        <span className="text-gray-400">加载编辑器...</span>
      </div>
    ),
  }
);

// 导出预览组件
export { RichTextPreview };
