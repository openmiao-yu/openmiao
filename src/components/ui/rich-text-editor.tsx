'use client';

import { useMemo } from 'react';

// 预览组件 - 用于显示格式化后的内容
interface RichTextPreviewProps {
  content: string;
  className?: string;
}

export function RichTextPreview({ content, className = '' }: RichTextPreviewProps) {
  return (
    <div 
      className={`rich-text-preview ${className}`}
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

// 富文本编辑器组件 - 使用 dynamic import
interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function RichTextEditorComponent({
  value,
  onChange,
  placeholder = '请输入内容...',
  className = '',
}: RichTextEditorProps) {
  const quillModules = useMemo(() => ({
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      [{ 'indent': '-1' }, { 'indent': '+1' }],
      [{ 'align': [] }],
      ['clean'],
    ],
  }), []);

  return (
    <div className={`rich-text-editor ${className}`}>
      <style jsx global>{`
        .rich-text-editor .ql-toolbar {
          border-top-left-radius: 0.375rem;
          border-top-right-radius: 0.375rem;
          border-color: #e5e7eb !important;
          background-color: #f9fafb;
        }
        .rich-text-editor .ql-container {
          border-bottom-left-radius: 0.375rem;
          border-bottom-right-radius: 0.375rem;
          border-color: #e5e7eb !important;
          font-family: inherit;
          font-size: 0.875rem;
        }
        .rich-text-editor .ql-editor {
          min-height: 200px;
          max-height: 400px;
          overflow-y: auto;
        }
        .rich-text-editor .ql-editor.ql-blank::before {
          color: #9ca3af;
          font-style: normal;
        }
        .rich-text-editor .ql-snow .ql-picker {
          height: auto !important;
        }
        .rich-text-editor .ql-toolbar.ql-snow .ql-picker.ql-expanded .ql-picker-label {
          border-color: #d1d5db;
        }
        .rich-text-editor .ql-tooltip {
          border-radius: 0.375rem;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }
      `}</style>
      {/* 导入 Quill CSS */}
      <style>{`
        @import url('https://cdn.quilljs.com/1.3.7/quill.snow.css');
      `}</style>
      <RichTextEditorInternal
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        modules={quillModules}
      />
    </div>
  );
}

// 内部编辑器组件
import { useState, useEffect } from 'react';
import type Quill from 'react-quill';

interface RichTextEditorInternalProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  modules?: Record<string, unknown>;
}

function RichTextEditorInternal({
  value,
  onChange,
  placeholder,
  modules
}: RichTextEditorInternalProps) {
  const [QuillComponent, setQuillComponent] = useState<typeof Quill | null>(null);

  useEffect(() => {
    import('react-quill').then((mod) => {
      setQuillComponent(() => mod.default);
    });
  }, []);

  if (!QuillComponent) {
    return (
      <div className="h-[250px] bg-gray-100 animate-pulse rounded-md flex items-center justify-center">
        <span className="text-gray-400">加载编辑器...</span>
      </div>
    );
  }

  return (
    <QuillComponent
      theme="snow"
      value={value}
      onChange={onChange}
      modules={modules}
      placeholder={placeholder}
    />
  );
}
