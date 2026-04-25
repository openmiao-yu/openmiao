'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';

interface Document {
  id: number;
  title: string;
  content: string;
  category: string;
  file_url?: string;
  original_filename?: string;
  file_type?: string;
  created_at: string;
  updated_at?: string | null;
}

// 安全的时间格式化函数
function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr || dateStr === 'null' || dateStr === 'undefined') {
    return '-';
  }
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) {
      return '-';
    }
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

export function SimpleKnowledgeBaseAdmin() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 上传相关状态
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('general');
  const [uploading, setUploading] = useState(false);

  // 打开上传弹窗时重置状态
  const openUploadDialog = () => {
    setSelectedFile(null);
    setUploadTitle('');
    setUploadCategory('general');
    setUploadDialogOpen(true);
  };

  // 编辑相关状态
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<Document | null>(null);
  const [editForm, setEditForm] = useState({ title: '', content: '', category: '' });
  const [saving, setSaving] = useState(false);

  // 新建文档相关状态
  const [newDialogOpen, setNewDialogOpen] = useState(false);
  const [newForm, setNewForm] = useState({ title: '', content: '', category: '' });

  // 删除相关状态
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // 加载文档列表
  async function loadDocuments() {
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

  useEffect(() => {
    loadDocuments();
  }, []);

  // 上传文件
  const handleUpload = async () => {
    if (!selectedFile) {
      alert('请选择要上传的文件');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('files', selectedFile); // 注意：后端期望的是 'files' 复数
      if (uploadTitle) formData.append('title', uploadTitle);
      if (uploadCategory) formData.append('category', uploadCategory);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const result = await res.json();

      if (result.success) {
        alert('文件上传成功！');
        setUploadDialogOpen(false);
        setSelectedFile(null);
        setUploadTitle('');
        setUploadCategory('general');
        await loadDocuments();
      } else {
        alert(result.error || '上传失败');
      }
    } catch (err: any) {
      alert(err.message || '上传失败');
    } finally {
      setUploading(false);
    }
  };

  // 新建文档
  const handleCreate = async () => {
    if (!newForm.title.trim() || !newForm.content.trim()) {
      alert('请填写标题和内容');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newForm),
      });

      const result = await res.json();

      if (result.success || res.ok) {
        setNewDialogOpen(false);
        setNewForm({ title: '', content: '', category: '' });
        await loadDocuments();
      } else {
        alert(result.error || '创建失败');
      }
    } catch (err: any) {
      alert(err.message || '创建失败');
    } finally {
      setSaving(false);
    }
  };

  // 更新文档
  const handleUpdate = async () => {
    if (!editingDoc || !editForm.title.trim() || !editForm.content.trim()) {
      alert('请填写标题和内容');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/documents', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingDoc.id,
          ...editForm,
        }),
      });

      const result = await res.json();

      if (result.success || res.ok) {
        setEditDialogOpen(false);
        setEditingDoc(null);
        await loadDocuments();
      } else {
        alert(result.error || '更新失败');
      }
    } catch (err: any) {
      alert(err.message || '更新失败');
    } finally {
      setSaving(false);
    }
  };

  // 删除文档
  const handleDelete = async () => {
    if (!deletingId) return;

    try {
      const res = await fetch(`/api/documents?id=${deletingId}`, { method: 'DELETE' });
      if (res.ok) {
        setDeleteDialogOpen(false);
        setDeletingId(null);
        await loadDocuments();
      } else {
        alert('删除失败');
      }
    } catch (err: any) {
      alert(err.message || '删除失败');
    }
  };

  // 下载文件
  const handleDownload = async (doc: Document) => {
    if (!doc.file_url) {
      alert('该文档没有可下载的文件');
      return;
    }

    try {
      // 直接使用 window.open 下载签名 URL
      // 签名 URL 本身带有下载指令，浏览器会自动下载
      window.open(doc.file_url, '_blank');
    } catch (err) {
      console.error('Download error:', err);
      // 如果 window.open 失败，尝试 fetch 方式
      try {
        const res = await fetch(doc.file_url);
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = doc.original_filename || doc.title;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } catch (err2) {
        console.error('Fallback download error:', err2);
        alert('下载失败，请尝试右键另存为');
      }
    }
  };

  // 获取文件类型图标
  const getFileIcon = (fileType: string) => {
    if (fileType?.includes('pdf')) return '📄';
    if (fileType?.includes('word') || fileType?.includes('doc')) return '📝';
    if (fileType?.includes('excel') || fileType?.includes('sheet')) return '📊';
    return '📎';
  };

  // 获取文件类型颜色
  const getFileTypeColor = (fileType: string) => {
    if (fileType?.includes('pdf')) return 'text-red-500';
    if (fileType?.includes('word') || fileType?.includes('doc')) return 'text-blue-500';
    if (fileType?.includes('excel') || fileType?.includes('sheet')) return 'text-green-500';
    return 'text-gray-500';
  };

  // 按分类分组文档
  const groupedDocs = documents.reduce((acc, doc) => {
    const cat = doc.category || 'general';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(doc);
    return acc;
  }, {} as Record<string, Document[]>);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <span className="text-2xl">📚</span>
              <h1 className="text-xl font-semibold">知识库管理</h1>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={openUploadDialog}
              >
                📤 上传文件
              </Button>
              <Button 
                variant="default"
                size="sm"
                onClick={() => {
                  setNewForm({ title: '', content: '', category: 'general' });
                  setNewDialogOpen(true);
                }}
              >
                ➕ 新建文档
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* 加载状态 */}
        {loading && (
          <div className="text-center py-12">
            <p className="text-gray-500">加载中...</p>
          </div>
        )}

        {/* 错误提示 */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            <p>错误: {error}</p>
          </div>
        )}

        {/* 文档列表 */}
        {!loading && !error && (
          <>
            {documents.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-gray-500 mb-4">暂无文档，请上传文件或新建文档</p>
                  <div className="flex justify-center gap-4">
                    <Button onClick={() => setUploadDialogOpen(true)}>上传文件</Button>
                    <Button variant="outline" onClick={() => setNewDialogOpen(true)}>新建文档</Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              Object.entries(groupedDocs).map(([category, docs]) => (
                <Card key={category} className="mb-6">
                  <CardContent className="p-0">
                    <div className="bg-gray-50 px-4 py-3 border-b">
                      <h2 className="font-medium text-gray-700">
                        📁 {category} ({docs.length} 篇)
                      </h2>
                    </div>
                    <div className="divide-y">
                      {docs.map((doc) => (
                        <div key={doc.id} className="p-4 hover:bg-gray-50">
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                {doc.file_url && (
                                  <span className={`text-lg ${getFileTypeColor(doc.file_type || '')}`}>
                                    {getFileIcon(doc.file_type || '')}
                                  </span>
                                )}
                                <h3 className="font-medium text-gray-900 truncate">{doc.title}</h3>
                                {doc.original_filename && (
                                  <span className="text-xs text-gray-400 truncate max-w-[150px]">
                                    ({doc.original_filename})
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-gray-500 line-clamp-2 mb-2">
                                {doc.content?.slice(0, 200)}
                                {doc.content?.length > 200 && '...'}
                              </p>
                              <div className="flex items-center gap-4 text-xs text-gray-400">
                                <span>创建: {formatDateTime(doc.created_at)}</span>
                                {doc.updated_at && doc.updated_at !== doc.created_at && (
                                  <span>更新: {formatDateTime(doc.updated_at)}</span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 ml-4">
                              {doc.file_url && (
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => handleDownload(doc)}
                                >
                                  📥 下载
                                </Button>
                              )}
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => {
                                  setEditingDoc(doc);
                                  setEditForm({
                                    title: doc.title,
                                    content: doc.content,
                                    category: doc.category,
                                  });
                                  setEditDialogOpen(true);
                                }}
                              >
                                ✏️ 编辑
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="text-red-500 hover:text-red-700"
                                onClick={() => {
                                  setDeletingId(doc.id);
                                  setDeleteDialogOpen(true);
                                }}
                              >
                                🗑️ 删除
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </>
        )}
      </main>

      {/* 上传文件弹窗 */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>上传文件</DialogTitle>
            <DialogDescription>
              支持 PDF、Word (.doc/.docx)、Excel (.xls/.xlsx)、CSV、TXT 等格式
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                选择文件 *
              </label>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setSelectedFile(file);
                  // 自动填充标题为文件名
                  if (file && !uploadTitle) {
                    setUploadTitle(file.name.replace(/\.[^/.]+$/, ''));
                  }
                }}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              {selectedFile && (
                <p className="mt-2 text-sm text-green-600">
                  已选择: {selectedFile.name}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                文档标题（留空则使用文件名）
              </label>
              <Input
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder="请输入文档标题"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                分类
              </label>
              <Input
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value)}
                placeholder="请输入分类名称"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleUpload} disabled={uploading || !selectedFile}>
              {uploading ? '上传中...' : '上传'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 新建文档弹窗 */}
      <Dialog open={newDialogOpen} onOpenChange={setNewDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>新建文档</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                标题 *
              </label>
              <Input
                value={newForm.title}
                onChange={(e) => setNewForm({ ...newForm, title: e.target.value })}
                placeholder="请输入文档标题"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                内容 *
              </label>
              <textarea
                value={newForm.content}
                onChange={(e) => setNewForm({ ...newForm, content: e.target.value })}
                placeholder="请输入文档内容"
                rows={6}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                分类
              </label>
              <Input
                value={newForm.category}
                onChange={(e) => setNewForm({ ...newForm, category: e.target.value })}
                placeholder="请输入分类名称"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleCreate} disabled={saving}>
              {saving ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 编辑文档弹窗 */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>编辑文档</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                标题 *
              </label>
              <Input
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                placeholder="请输入文档标题"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                内容 *
              </label>
              <textarea
                value={editForm.content}
                onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                placeholder="请输入文档内容"
                rows={6}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                分类
              </label>
              <Input
                value={editForm.category}
                onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                placeholder="请输入分类名称"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleUpdate} disabled={saving}>
              {saving ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认弹窗 */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>
              确定要删除这个文档吗？此操作无法撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              取消
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
