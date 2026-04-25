'use client';

import { useState, useEffect } from 'react';

interface Document {
  id: number;
  title: string;
  content: string;
  category: string;
  created_at: string;
  updated_at?: string | null;
}

export function SimpleKnowledgeBaseAdmin() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const res = await fetch('/api/documents');
        const data = await res.json();
        setDocuments(Array.isArray(data) ? data : (data.data || []));
        setError(null);
      } catch (err: any) {
        setError(err.message);
        console.error('Load error:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <h1 className="text-2xl font-bold mb-4">知识库管理（简化版）</h1>
      
      {loading && <p>加载中...</p>}
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          <p>错误: {error}</p>
        </div>
      )}
      
      {!loading && !error && (
        <div className="bg-white rounded-lg shadow p-4">
          <p className="mb-4">共有 {documents.length} 个文档</p>
          <ul className="space-y-2">
            {documents.map((doc) => (
              <li key={doc.id} className="border-b pb-2">
                <span className="font-medium">{doc.title}</span>
                <span className="text-gray-500 text-sm ml-2">[{doc.category}]</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
