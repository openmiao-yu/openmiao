'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, Plus, Edit, Trash2, Eye, Loader2, Upload, Download, Search, FileText, X, Check, ChevronDown, ChevronUp, File, FileSpreadsheet } from 'lucide-react';
import { cn } from '@/lib/utils';

// 安全的时间格式化函数
function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr || dateStr === 'null' || dateStr === 'undefined') {
    return '-';
  }
  try {
    const date = new Date(dateStr);
    // 检查是否是有效日期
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

export function KnowledgeBaseAdmin() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<Document | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [viewingDoc, setViewingDoc] = useState<Document | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({ title: '', content: '', category: '' });
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [selectedDocs, setSelectedDocs] = useState<number[]>([]);
  const [uploadFiles, setUploadFiles] = useState<FileList | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/documents');
      const data = await res.json();
      // API 返回的是数组格式
      setDocuments(Array.isArray(data) ? data : (data.data || []));
    } catch (error) {
      console.error('Failed to load documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const openNewDialog = () => {
    setEditingDoc(null);
    setFormData({ title: '', content: '', category: '' });
    setIsDialogOpen(true);
  };

  const openEditDialog = (doc: Document) => {
    setEditingDoc(doc);
    setFormData({ title: doc.title, content: doc.content, category: doc.category });
    setIsDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.title.trim() || !formData.content.trim()) return;

    try {
      setSubmitting(true);
      const url = '/api/documents';
      const method = editingDoc ? 'PUT' : 'POST';
      const body = editingDoc 
        ? { id: editingDoc.id, ...formData }
        : formData;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (res.ok) {
        await loadDocuments();
        setIsDialogOpen(false);
        setEditingDoc(null);
      } else {
        const error = await res.json();
        alert(error.error || '保存失败');
      }
    } catch (error) {
      console.error('Failed to save document:', error);
      alert('保存失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      const res = await fetch(`/api/documents?id=${deleteId}`, { method: 'DELETE' });
      if (res.ok) {
        await loadDocuments();
        setDeleteId(null);
      } else {
        alert('删除失败');
      }
    } catch (error) {
      console.error('Failed to delete document:', error);
      alert('删除失败');
    }
  };

  // 上传文件
  const handleUpload = async () => {
    if (!uploadFiles || uploadFiles.length === 0) {
      alert('请选择要上传的文件');
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      
      for (let i = 0; i < uploadFiles.length; i++) {
        formData.append('files', uploadFiles[i]);
      }
      if (uploadTitle) formData.append('title', uploadTitle);
      if (uploadCategory) formData.append('category', uploadCategory);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      const result = await res.json();

      if (res.ok && result.success) {
        // 计算导入的课程总数
        let totalCourses = 0;
        if (result.data) {
          for (const item of result.data) {
            if (item.courses_imported) {
              totalCourses += item.courses_imported;
            }
          }
        }
        
        let successMsg = `成功上传 ${result.data?.length || 0} 个文件`;
        if (totalCourses > 0) {
          successMsg += `，自动导入 ${totalCourses} 条课程数据到课程管理`;
        }
        alert(successMsg);
        await loadDocuments();
        setIsUploadOpen(false);
        setUploadFiles(null);
        setUploadTitle('');
        setUploadCategory('');
        if (fileInputRef.current) fileInputRef.current.value = '';
      } else {
        alert(result.error || '上传失败');
      }
    } catch (error) {
      console.error('Failed to upload:', error);
      alert('上传失败');
    } finally {
      setUploading(false);
    }
  };

  // 下载文件
  const handleDownload = async (doc: Document) => {
    if (!doc.file_url) {
      alert('该文档没有可下载的文件');
      return;
    }

    try {
      const res = await fetch(doc.file_url);
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = doc.original_filename || doc.title;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to download:', error);
      alert('下载失败');
    }
  };

  // 批量删除选中文档
  const handleBatchDelete = async () => {
    if (selectedDocs.length === 0) return;
    
    try {
      for (const id of selectedDocs) {
        await fetch(`/api/documents?id=${id}`, { method: 'DELETE' });
      }
      setSelectedDocs([]);
      await loadDocuments();
    } catch (error) {
      console.error('Failed to batch delete:', error);
      alert('批量删除失败');
    }
  };

  // 导出选中文档为CSV
  const exportSelectedDocs = () => {
    const docsToExport = selectedDocs.length > 0 
      ? documents.filter(d => selectedDocs.includes(d.id))
      : documents;
    
    if (docsToExport.length === 0) {
      alert('没有可导出的文档');
      return;
    }

    const headers = ['标题', '分类', '内容'];
    const rows = docsToExport.map(doc => [
      `"${doc.title.replace(/"/g, '""')}"`,
      `"${doc.category.replace(/"/g, '""')}"`,
      `"${doc.content.replace(/"/g, '""').replace(/\n/g, ' ')}"`
    ]);
    
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `knowledge_base_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // 导出Excel模板
  const exportTemplate = () => {
    const template = `课程名称,地区,开课月份,开课日期,天数,价格,讲师
新员工入职培训,上海,3月,15日,3天,2999,张老师
管理技能提升,北京,4月,20日,5天,5999,李老师
销售技巧培训,广州,5月,10日,2天,1999,王老师`;
    
    const blob = new Blob(['\ufeff' + template], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '知识库导入模板.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const toggleCategory = (cat: string) => {
    setExpandedCategories(prev => ({ ...prev, [cat]: !prev[cat] }));
  };

  const groupedDocs = documents.reduce((acc, doc) => {
    const cat = doc.category || '未分类';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(doc);
    return acc;
  }, {} as Record<string, Document[]>);

  const filteredDocs = documents.filter(doc => {
    const matchSearch = !search || 
      doc.title.toLowerCase().includes(search.toLowerCase()) ||
      doc.content.toLowerCase().includes(search.toLowerCase());
    const matchCategory = !category || doc.category === category;
    return matchSearch && matchCategory;
  });

  const toggleSelectAll = () => {
    if (selectedDocs.length === filteredDocs.length) {
      setSelectedDocs([]);
    } else {
      setSelectedDocs(filteredDocs.map(d => d.id));
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedDocs(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const categories = [...new Set(documents.map(d => d.category).filter(Boolean))];

  const getFileIcon = (fileType: string) => {
    if (fileType?.includes('sheet') || fileType?.includes('excel') || fileType?.includes('csv')) {
      return <FileSpreadsheet className="w-4 h-4 text-green-600" />;
    }
    if (fileType?.includes('pdf')) {
      return <File className="w-4 h-4 text-red-600" />;
    }
    return <FileText className="w-4 h-4 text-blue-600" />;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => window.location.href = '/admin'}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <FileText className="w-6 h-6 text-blue-600" />
              <h1 className="text-xl font-semibold">知识库管理</h1>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={exportSelectedDocs}>
                <Download className="w-4 h-4 mr-2" />
                导出{selectedDocs.length > 0 ? `(${selectedDocs.length})` : ''}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setIsUploadOpen(true)}>
                <Upload className="w-4 h-4 mr-2" />
                上传文件
              </Button>
              {selectedDocs.length > 0 && (
                <Button variant="destructive" size="sm" onClick={handleBatchDelete}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  批量删除({selectedDocs.length})
                </Button>
              )}
              <Button size="sm" onClick={openNewDialog}>
                <Plus className="w-4 h-4 mr-2" />
                新建文档
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 搜索和筛选 */}
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="搜索文档标题或内容..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <select
            value={category}
            onChange={e => setCategory(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-md text-sm"
          >
            <option value="">全部分类</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* 文档列表 */}
        <Card>
          <CardHeader>
            <CardTitle>文档列表</CardTitle>
            <CardDescription>
              共 {documents.length} 篇文档
              {selectedDocs.length > 0 && `，已选择 ${selectedDocs.length} 篇`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
              </div>
            ) : filteredDocs.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>{search || category ? '没有找到匹配的文档' : '暂无文档，点击上方按钮添加'}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {Object.entries(groupedDocs)
                  .filter(([cat]) => !category || cat === category)
                  .map(([cat, docs]) => {
                    const filteredInCategory = docs.filter(doc => 
                      !search || 
                      doc.title.toLowerCase().includes(search.toLowerCase()) ||
                      doc.content.toLowerCase().includes(search.toLowerCase())
                    );
                    if (filteredInCategory.length === 0) return null;
                    
                    const isExpanded = expandedCategories[cat] !== false;
                    
                    return (
                      <div key={cat} className="border border-gray-200 rounded-lg">
                        <div 
                          className="flex items-center justify-between p-3 bg-gray-50 cursor-pointer"
                          onClick={() => toggleCategory(cat)}
                        >
                          <div className="flex items-center gap-2">
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-gray-400" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-gray-400" />
                            )}
                            <Badge variant="outline">{cat}</Badge>
                            <span className="text-sm text-gray-500">{filteredInCategory.length} 篇</span>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingDoc(null);
                              setFormData({ title: '', content: '', category: cat });
                              setIsDialogOpen(true);
                            }}
                          >
                            <Plus className="w-4 h-4 mr-1" />
                            添加
                          </Button>
                        </div>
                        
                        {isExpanded && (
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="w-10">
                                  <input
                                    type="checkbox"
                                    checked={filteredInCategory.every(d => selectedDocs.includes(d.id))}
                                    onChange={() => {
                                      const ids = filteredInCategory.map(d => d.id);
                                      if (ids.every(id => selectedDocs.includes(id))) {
                                        setSelectedDocs(prev => prev.filter(id => !ids.includes(id)));
                                      } else {
                                        setSelectedDocs(prev => [...new Set([...prev, ...ids])]);
                                      }
                                    }}
                                    className="rounded"
                                  />
                                </TableHead>
                                <TableHead>文件</TableHead>
                                <TableHead>标题</TableHead>
                                <TableHead>内容预览</TableHead>
                                <TableHead>更新时间</TableHead>
                                <TableHead className="w-40">操作</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {filteredInCategory.map(doc => (
                                <TableRow key={doc.id}>
                                  <TableCell>
                                    <input
                                      type="checkbox"
                                      checked={selectedDocs.includes(doc.id)}
                                      onChange={() => toggleSelect(doc.id)}
                                      className="rounded"
                                    />
                                  </TableCell>
                                  <TableCell>
                                    {doc.file_url ? (
                                      <div className="flex items-center gap-1">
                                        {getFileIcon(doc.file_type || '')}
                                        <span className="text-xs text-gray-500 truncate max-w-[60px]">
                                          {doc.original_filename?.slice(-10) || '文件'}
                                        </span>
                                      </div>
                                    ) : (
                                      <span className="text-gray-400 text-xs">手动创建</span>
                                    )}
                                  </TableCell>
                                  <TableCell className="font-medium max-w-[200px]">
                                    <div className="truncate">{doc.title}</div>
                                  </TableCell>
                                  <TableCell className="text-gray-500 max-w-[200px]">
                                    <div className="truncate">{doc.content.slice(0, 50)}...</div>
                                  </TableCell>
                                  <TableCell className="text-gray-400 text-sm">
                                    {formatDateTime(doc.updated_at || doc.created_at)}
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex items-center gap-1">
                                      <Button variant="ghost" size="icon" onClick={() => setViewingDoc(doc)}>
                                        <Eye className="w-4 h-4" />
                                      </Button>
                                      {doc.file_url && (
                                        <Button variant="ghost" size="icon" onClick={() => handleDownload(doc)}>
                                          <Download className="w-4 h-4 text-green-600" />
                                        </Button>
                                      )}
                                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(doc)}>
                                        <Edit className="w-4 h-4" />
                                      </Button>
                                      <Button variant="ghost" size="icon" onClick={() => setDeleteId(doc.id)}>
                                        <Trash2 className="w-4 h-4 text-red-500" />
                                      </Button>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* 上传文件弹窗 */}
      <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>上传文档</DialogTitle>
            <DialogDescription>
              支持 Word(.docx)、PDF(.pdf)、Excel(.xlsx/.csv) 格式
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">选择文件（可多选）</label>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".docx,.doc,.pdf,.xlsx,.xls,.csv"
                onChange={(e) => setUploadFiles(e.target.files)}
                className="mt-1 w-full p-3 border border-gray-200 rounded-md"
              />
              <p className="text-xs text-gray-500 mt-1">
                支持 docx, pdf, xlsx, xls, csv 格式
              </p>
            </div>
            <div>
              <label className="text-sm font-medium">分类</label>
              <Input
                placeholder="输入或选择分类"
                value={uploadCategory}
                onChange={e => setUploadCategory(e.target.value)}
                list="upload-categories"
                className="mt-1"
              />
              <datalist id="upload-categories">
                {categories.map(cat => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>
            <div>
              <Button variant="outline" size="sm" onClick={exportTemplate}>
                <Download className="w-4 h-4 mr-2" />
                下载导入模板
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsUploadOpen(false)}>取消</Button>
            <Button onClick={handleUpload} disabled={uploading || !uploadFiles}>
              {uploading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              上传
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 新建/编辑文档弹窗 */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingDoc ? '编辑文档' : '新建文档'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">标题 *</label>
              <Input
                placeholder="输入文档标题"
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">分类 *</label>
              <Input
                placeholder="输入或选择分类"
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
                list="edit-categories"
                className="mt-1"
              />
              <datalist id="edit-categories">
                {categories.map(cat => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="text-sm font-medium">内容 *</label>
              <textarea
                value={formData.content}
                onChange={e => setFormData({ ...formData, content: e.target.value })}
                placeholder="输入文档内容..."
                rows={10}
                className="mt-1 w-full p-3 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>取消</Button>
            <Button onClick={handleSubmit} disabled={submitting || !formData.title.trim() || !formData.content.trim()}>
              {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {editingDoc ? '保存修改' : '创建'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 查看文档详情弹窗 */}
      <Dialog open={!!viewingDoc} onOpenChange={() => setViewingDoc(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2">
              {viewingDoc?.file_url && getFileIcon(viewingDoc.file_type || '')}
              <DialogTitle>{viewingDoc?.title}</DialogTitle>
            </div>
            <DialogDescription>
              {viewingDoc?.category}
              {viewingDoc?.original_filename && ` - ${viewingDoc.original_filename}`}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[400px] overflow-y-auto">
            <pre className="whitespace-pre-wrap text-sm text-gray-700 bg-gray-50 p-4 rounded-md">
              {viewingDoc?.content}
            </pre>
          </div>
          <DialogFooter>
            {viewingDoc?.file_url && (
              <Button variant="outline" onClick={() => viewingDoc && handleDownload(viewingDoc)}>
                <Download className="w-4 h-4 mr-2" />
                下载原文件
              </Button>
            )}
            <Button variant="outline" onClick={() => setViewingDoc(null)}>关闭</Button>
            <Button onClick={() => {
              if (viewingDoc) {
                setViewingDoc(null);
                openEditDialog(viewingDoc);
              }
            }}>
              <Edit className="w-4 h-4 mr-2" />
              编辑
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认弹窗 */}
      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
          </DialogHeader>
          <p className="py-4">确定要删除这篇文档吗？此操作无法撤销。</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>取消</Button>
            <Button variant="destructive" onClick={handleDelete}>删除</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
