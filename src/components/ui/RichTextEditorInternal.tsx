'use client';

import { useMemo } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { cn } from '@/lib/utils';

interface RichTextEditorInternalProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

const quillModules = {
  toolbar: [
    [{ 'header': [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ 'color': [] }, { 'background': [] }],
    [{ 'list': 'ordered' }, { 'list': 'bullet' }],
    [{ 'indent': '-1' }, { 'indent': '+1' }],
    [{ 'align': [] }],
    ['clean'],
  ],
};

export function RichTextEditorInternal({
  value,
  onChange,
  placeholder = '请输入内容...',
  className = '',
}: RichTextEditorInternalProps) {
  return (
    <div className={cn('rich-text-editor', className)}>
      <ReactQuill
        theme="snow"
        value={value}
        onChange={onChange}
        modules={quillModules}
        placeholder={placeholder}
      />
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
    </div>
  );
}
