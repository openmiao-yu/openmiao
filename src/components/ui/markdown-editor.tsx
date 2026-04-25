'use client';

import { useState, useRef, useEffect } from 'react';
import { Bold, Italic, Underline, List, ListOrdered, Heading } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

// 简单的 Markdown 渲染
function renderMarkdown(text: string): string {
  if (!text) return '';
  
  let html = text
    // 转义 HTML 标签
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    // 加粗 **文字** 或 __文字__
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.+?)__/g, '<strong>$1</strong>')
    // 斜体 *文字* 或 _文字_
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/_(.+?)_/g, '<em>$1</em>')
    // 下划线
    .replace(/<u>(.+?)<\/u>/g, '<u>$1</u>')
    // 标题 # 文字
    .replace(/^### (.+)$/gm, '<h3 class="text-lg font-semibold mt-3 mb-1">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="text-xl font-semibold mt-4 mb-2">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="text-2xl font-bold mt-4 mb-2">$1</h1>')
    // 列表
    .replace(/^- (.+)$/gm, '<li class="ml-4">$1</li>')
    .replace(/^(\d+)\. (.+)$/gm, '<li class="ml-4 list-decimal">$2</li>')
    // 换行
    .replace(/\n/g, '<br/>');
  
  return html;
}

export function MarkdownEditor({ value, onChange, placeholder }: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insertFormat = (prefix: string, suffix: string = prefix) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.substring(start, end);
    
    const newText = value.substring(0, start) + prefix + selectedText + suffix + value.substring(end);
    onChange(newText);

    // 恢复焦点并选中格式化的文本
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, end + prefix.length);
    }, 0);
  };

  const toolbarButtons = [
    { icon: Bold, label: '加粗', prefix: '**', suffix: '**' },
    { icon: Italic, label: '斜体', prefix: '*', suffix: '*' },
    { icon: Underline, label: '下划线', prefix: '<u>', suffix: '</u>' },
    { icon: List, label: '无序列表', prefix: '\n- ', suffix: '' },
    { icon: ListOrdered, label: '有序列表', prefix: '\n1. ', suffix: '' },
    { icon: Heading, label: '标题', prefix: '\n## ', suffix: '' },
  ];

  return (
    <div className="space-y-2">
      {/* 工具栏 */}
      <div className="flex items-center gap-1 p-2 bg-gray-100 rounded-t-lg border border-b-0 border-gray-200">
        {toolbarButtons.map((btn, i) => (
          <Button
            key={i}
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            title={btn.label}
            onClick={() => insertFormat(btn.prefix, btn.suffix)}
          >
            <btn.icon className="w-4 h-4" />
          </Button>
        ))}
      </div>
      
      {/* 文本编辑器 */}
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          "w-full min-h-[200px] p-3 rounded-b-lg border border-gray-200",
          "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent",
          "resize-y font-mono text-sm"
        )}
      />
    </div>
  );
}

export function MarkdownPreview({ content }: { content: string }) {
  const html = renderMarkdown(content);
  
  if (!content) {
    return <p className="text-gray-400">暂无内容预览...</p>;
  }

  return (
    <Card className="bg-gray-50">
      <CardContent className="p-4">
        <div 
          className="prose prose-sm max-w-none"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </CardContent>
    </Card>
  );
}
