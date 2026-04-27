'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Document {
  id: number;
  title: string;
  content: string;
  category: string;
  file_url?: string;
  original_filename?: string;
  file_type?: string;
  doc_code?: string;
  content_preview?: string;
  is_top?: boolean;
  is_recommend?: boolean;
  is_active?: boolean;
  tags?: string;
  created_at: string;
  updated_at?: string;
}

interface Category {
  id: number;
  name: string;
  parent_id?: number;
  children?: Category[];
  count?: number;
}

// 安全的时间格式化
function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr || dateStr === 'null' || dateStr === 'undefined') return '-';
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '-';
    return date.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  } catch { return '-'; }
}

// 获取文件类型图标
function getFileIcon(fileType: string) {
  if (fileType?.includes('pdf')) return '📄';
  if (fileType?.includes('word') || fileType?.includes('doc')) return '📝';
  if (fileType?.includes('excel') || fileType?.includes('sheet')) return '📊';
  return '📎';
}

export default function KnowledgeBaseAdmin() {
  // 数据状态
  const [documents, setDocuments] = useState<Document[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // 分页
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 筛选
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<string>('all');
  const [isTop, setIsTop] = useState<string>('all');
  const [isRecommend, setIsRecommend] = useState<string>('all');

  // 选择
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [selectAll, setSelectAll] = useState(false);
  const [expandedCats, setExpandedCats] = useState<Set<number>>(new Set());

  // 弹窗
  const [newDocDialog, setNewDocDialog] = useState(false);
  const [editDocDialog, setEditDocDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [batchDeleteDialog, setBatchDeleteDialog] = useState(false);
  const [batchCategoryDialog, setBatchCategoryDialog] = useState(false);
  const [batchCategoryValue, setBatchCategoryValue] = useState('');
  const [categoryDialog, setCategoryDialog] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  // 表单
  const [newForm, setNewForm] = useState({ title: '', content: '', category: '', tags: '' });
  const [editForm, setEditForm] = useState<Document | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  // 加载数据
  async function loadCategories() {
    try {
      const res = await fetch('/api/documents/categories');
      const data = await res.json();
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Load categories error:', err);
    }
  }

  async function loadDocuments() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategory !== 'all') params.set('category', selectedCategory);
      if (keyword) params.set('keyword', keyword);
      if (status !== 'all') params.set('status', status);
      if (isTop !== 'all') params.set('isTop', isTop);
      if (isRecommend !== 'all') params.set('isRecommend', isRecommend);
      params.set('page', page.toString());
      params.set('pageSize', pageSize.toString());

      const res = await fetch(`/api/documents?${params}`);
      const data = await res.json();
      
      setDocuments(data.data || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
      setSelectedIds(new Set());
      setSelectAll(false);
    } catch (err) {
      console.error('Load documents error:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [page, pageSize, selectedCategory, status, isTop, isRecommend]);

  // 搜索
  function handleSearch() {
    setPage(1);
    loadDocuments();
  }

  function handleReset() {
    setKeyword('');
    setStatus('all');
    setIsTop('all');
    setIsRecommend('all');
    setPage(1);
    loadDocuments();
  }

  // 选择
  function toggleSelect(id: number) {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  }

  function toggleSelectAll() {
    if (selectAll) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(documents.map(d => d.id)));
    }
    setSelectAll(!selectAll);
  }

  // 下载文件（强制下载）
  async function handleDownload(doc: Document) {
    if (!doc.file_url) {
      alert('该文档没有可下载的文件');
      return;
    }

    try {
      const response = await fetch(doc.file_url);
      if (!response.ok) throw new Error('下载失败');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = doc.original_filename || doc.title || 'download';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download error:', err);
      // 备用方案：直接打开链接
      window.open(doc.file_url, '_blank');
    }
  }

  // 新建文档
  async function handleCreate() {
    if (!newForm.title.trim()) {
      alert('请输入知识标题');
      return;
    }
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newForm,
          category: newForm.category || '知识库',
        }),
      });
      const result = await res.json();
      if (result.success) {
        setNewDocDialog(false);
        setNewForm({ title: '', content: '', category: '', tags: '' });
        loadDocuments();
        loadCategories();
      } else {
        alert(result.error || '创建失败');
      }
    } catch (err) {
      alert('创建失败');
    }
  }

  // 更新文档
  async function handleUpdate() {
    if (!editForm) return;
    try {
      const res = await fetch('/api/documents', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const result = await res.json();
      if (result.success) {
        setEditDocDialog(false);
        setEditForm(null);
        loadDocuments();
        loadCategories();
      } else {
        alert(result.error || '更新失败');
      }
    } catch (err) {
      alert('更新失败');
    }
  }

  // 删除文档
  async function handleDelete() {
    if (!deleteId) return;
    try {
      const res = await fetch(`/api/documents?id=${deleteId}`, { method: 'DELETE' });
      if (res.ok) {
        setDeleteDialog(false);
        setDeleteId(null);
        loadDocuments();
        loadCategories();
      } else {
        alert('删除失败');
      }
    } catch (err) {
      alert('删除失败');
    }
  }

  // 批量修改分类
  async function handleBatchCategory() {
    if (selectedIds.size === 0) return;
    if (!batchCategoryValue) {
      alert('请选择目标分类');
      return;
    }
    try {
      const res = await fetch('/api/documents/batch-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          ids: Array.from(selectedIds),
          category: batchCategoryValue === '未分类' ? '' : batchCategoryValue 
        }),
      });
      const result = await res.json();
      if (result.success) {
        setBatchCategoryDialog(false);
        setBatchCategoryValue('');
        setSelectedIds(new Set());
        loadDocuments();
        toast.success(`修改成功：已将 ${selectedCount} 篇知识移动到"${batchCategoryValue}"分类`);
      } else {
        toast.error('修改失败');
      }
    } catch (err) {
      alert('修改失败');
    }
  }

  // 批量删除
  async function handleBatchDelete() {
    if (selectedIds.size === 0) return;
    try {
      const res = await fetch('/api/documents/batch-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      });
      const result = await res.json();
      if (result.success) {
        setBatchDeleteDialog(false);
        setSelectedIds(new Set());
        setSelectAll(false);
        loadDocuments();
        loadCategories();
        alert(`成功删除 ${selectedIds.size} 篇知识`);
      } else {
        alert(result.error || '删除失败');
      }
    } catch (err) {
      alert('删除失败');
    }
  }

  // 批量启用/停用
  async function handleBatchToggle(active: boolean) {
    if (selectedIds.size === 0) return;
    try {
      for (const id of selectedIds) {
        await fetch('/api/documents', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, is_active: active }),
        });
      }
      setSelectedIds(new Set());
      setSelectAll(false);
      loadDocuments();
      alert(`${active ? '启用' : '停用'}成功`);
    } catch (err) {
      alert('操作失败');
    }
  }

  // 分类管理
  async function handleCreateCategory() {
    if (!newCategoryName.trim()) return;
    try {
      const res = await fetch('/api/documents/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCategoryName }),
      });
      if (res.ok) {
        setNewCategoryName('');
        loadCategories();
        setCategoryDialog(false);
      }
    } catch (err) {
      alert('创建失败');
    }
  }

  async function handleDeleteCategory(id: number) {
    if (!confirm('确定要删除该分类吗？该分类下的知识将移动到"知识库"分类。')) return;
    try {
      const res = await fetch(`/api/documents/categories?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadCategories();
        loadDocuments();
      } else {
        const data = await res.json();
        alert(data.error || '删除失败');
      }
    } catch (err) {
      alert('删除失败');
    }
  }

  // 导出
  function handleExport() {
    const selected = selectedIds.size > 0 
      ? documents.filter(d => selectedIds.has(d.id))
      : documents;
    
    const headers = ['知识编号', '知识标题', '分类', '内容预览', '状态', '创建时间'];
    const rows = selected.map(d => [
      d.doc_code || `KB${d.id}`,
      d.title,
      d.category,
      d.content_preview || '',
      d.is_active === false ? '已停用' : '启用',
      formatDateTime(d.created_at),
    ]);

    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `知识库导出_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const selectedCount = selectedIds.size;

  // 渲染分类树
  function renderCategoryTree(cats: Category[], level = 0): React.ReactNode {
    return cats.map(cat => (
      <div key={cat.id}>
        <div
          className={`flex items-center justify-between px-3 py-2 hover:bg-gray-100 cursor-pointer rounded ${selectedCategory === cat.name ? 'bg-orange-50 border-orange-200' : ''}`}
          style={{ paddingLeft: `${12 + level * 16}px` }}
          onClick={() => {
            setSelectedCategory(cat.name);
            setPage(1);
          }}
        >
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {cat.children && cat.children.length > 0 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const newSet = new Set(expandedCats);
                  if (newSet.has(cat.id)) newSet.delete(cat.id);
                  else newSet.add(cat.id);
                  setExpandedCats(newSet);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                {expandedCats.has(cat.id) ? '▼' : '▶'}
              </button>
            )}
            <span className="truncate">{cat.name}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteCategory(cat.id);
              }}
              className="text-gray-400 hover:text-red-500 p-1"
              title="删除分类"
            >
              ×
            </button>
          </div>
        </div>
        {cat.children && expandedCats.has(cat.id) && renderCategoryTree(cat.children, level + 1)}
      </div>
    ));
  }

  // 渲染分类选择器（支持2层）
  function renderCategoryOptions(cats: Category[], level = 0, path = ''): React.ReactNode {
    return cats.map(cat => {
      const currentPath = path ? `${path} > ${cat.name}` : cat.name;
      const canAddChild = level < 2; // 最多2层
      return (
        <div key={cat.id}>
          <div className="flex items-center gap-2">
            <SelectItem value={cat.name}>{currentPath}</SelectItem>
          </div>
          {cat.children && cat.children.length > 0 && renderCategoryOptions(cat.children, level + 1, cat.name)}
        </div>
      );
    });
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* 左侧分类栏 */}
      <div className="w-56 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-3 border-b border-gray-200 flex items-center justify-between">
          <h2 className="font-medium text-gray-700">知识分类</h2>
          <button
            onClick={() => setCategoryDialog(true)}
            className="text-gray-400 hover:text-orange-500"
            title="分类设置"
          >
            ⚙️
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {/* 全部 */}
          <div
            className={`flex items-center px-3 py-2 hover:bg-gray-100 cursor-pointer ${selectedCategory === 'all' ? 'bg-orange-50 text-orange-600' : ''}`}
            onClick={() => { setSelectedCategory('all'); setPage(1); }}
          >
            <span className="flex-1">全部</span>
            <span className="text-xs text-gray-400">{total}</span>
          </div>
          {renderCategoryTree(categories)}
        </div>
      </div>

      {/* 右侧主内容 */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* 顶部筛选区 */}
        <div className="bg-white border-b border-gray-200 p-4">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex items-center gap-2">
              <Input
                placeholder="知识名称/标签"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="w-48"
              />
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="w-28">
                  <SelectValue placeholder="状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部状态</SelectItem>
                  <SelectItem value="active">启用</SelectItem>
                  <SelectItem value="inactive">停用</SelectItem>
                </SelectContent>
              </Select>
              <Select value={isTop} onValueChange={setIsTop}>
                <SelectTrigger className="w-28">
                  <SelectValue placeholder="置顶" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部</SelectItem>
                  <SelectItem value="true">已置顶</SelectItem>
                </SelectContent>
              </Select>
              <Select value={isRecommend} onValueChange={setIsRecommend}>
                <SelectTrigger className="w-28">
                  <SelectValue placeholder="推荐" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部</SelectItem>
                  <SelectItem value="true">已推荐</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleSearch} className="bg-orange-500 hover:bg-orange-600">查询</Button>
            <Button variant="outline" onClick={handleReset}>重置</Button>
          </div>

          {/* 批量操作区 */}
          <div className="flex items-center gap-2 flex-wrap">
            <Button size="sm" onClick={() => {
              setNewForm({ title: '', content: '', category: selectedCategory === 'all' ? '' : selectedCategory, tags: '' });
              setNewDocDialog(true);
            }} className="bg-orange-500 hover:bg-orange-600">
              + 新增
            </Button>
            {selectedCount > 0 ? (
              <>
                <Button size="sm" variant="outline" onClick={() => handleBatchToggle(true)}>启用</Button>
                <Button size="sm" variant="outline" onClick={() => handleBatchToggle(false)}>停用</Button>
                <Button size="sm" variant="outline" onClick={() => setBatchCategoryDialog(true)}>修改分类</Button>
                <Button size="sm" variant="outline" onClick={handleExport}>导出</Button>
                <Button size="sm" variant="destructive" onClick={() => setBatchDeleteDialog(true)}>
                  删除 ({selectedCount})
                </Button>
                <span className="text-sm text-gray-500 ml-2">已选择 {selectedCount} 项</span>
              </>
            ) : (
              <>
                <Button size="sm" variant="outline" onClick={handleExport}>导出</Button>
                <Button size="sm" variant="outline">修改导入</Button>
              </>
            )}
          </div>
        </div>

        {/* 表格区 */}
        <div className="flex-1 overflow-auto p-4">
          <table className="w-full bg-white rounded-lg overflow-hidden shadow">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left w-10">
                  <Checkbox checked={selectAll} onCheckedChange={toggleSelectAll} />
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">知识名称</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 w-28">知识编号</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 w-24">分类</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 w-24">状态</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 w-40">最后更新时间</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-gray-600 w-48">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-500">加载中...</td>
                </tr>
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-500">暂无数据</td>
                </tr>
              ) : (
                documents.map(doc => (
                  <tr key={doc.id} className={`hover:bg-gray-50 ${selectedIds.has(doc.id) ? 'bg-orange-50' : ''}`}>
                    <td className="px-4 py-3">
                      <Checkbox checked={selectedIds.has(doc.id)} onCheckedChange={() => toggleSelect(doc.id)} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {doc.file_url && <span>{getFileIcon(doc.file_type || '')}</span>}
                        <div className="title-wrapper" title={doc.title}>
                          <span className={`font-medium ${doc.is_top ? 'text-orange-600' : 'text-gray-900'}`}>
                            {doc.title}
                          </span>
                          {doc.is_top && <span className="ml-1 text-xs bg-orange-100 text-orange-600 px-1 rounded">置顶</span>}
                          {doc.is_recommend && <span className="ml-1 text-xs bg-green-100 text-green-600 px-1 rounded">推荐</span>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{doc.doc_code || `KB${doc.id}`}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{doc.category}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded ${doc.is_active === false ? 'bg-gray-100 text-gray-500' : 'bg-green-100 text-green-600'}`}>
                        {doc.is_active === false ? '已停用' : '启用'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{formatDateTime(doc.updated_at || doc.created_at)}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditForm({ ...doc });
                            setEditDocDialog(true);
                          }}
                        >
                          编辑
                        </Button>
                        {doc.file_url && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDownload(doc)}
                          >
                            下载
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-500"
                          onClick={() => {
                            setDeleteId(doc.id);
                            setDeleteDialog(true);
                          }}
                        >
                          删除
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 分页区 */}
        <div className="bg-white border-t border-gray-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            共 {total} 条
            <Select value={pageSize.toString()} onValueChange={(v) => { setPageSize(parseInt(v)); setPage(1); }}>
              <SelectTrigger className="w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10条/页</SelectItem>
                <SelectItem value="20">20条/页</SelectItem>
                <SelectItem value="50">50条/页</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-1">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(1)}>首页</Button>
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>上一页</Button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let p = Math.max(1, Math.min(page - 2, totalPages - 4));
              return p + i;
            }).filter(p => p >= 1 && p <= totalPages).map(p => (
              <Button
                key={p}
                size="sm"
                variant={p === page ? 'default' : 'outline'}
                className={p === page ? 'bg-orange-500' : ''}
                onClick={() => setPage(p)}
              >
                {p}
              </Button>
            ))}
            <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>下一页</Button>
            <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(totalPages)}>末页</Button>
            <span className="text-sm text-gray-500 ml-2">跳至</span>
            <Input
              type="number"
              min={1}
              max={totalPages}
              value={page}
              onChange={(e) => {
                const p = parseInt(e.target.value);
                if (p >= 1 && p <= totalPages) setPage(p);
              }}
              className="w-16"
            />
            <span className="text-sm text-gray-500">页</span>
          </div>
        </div>
      </div>

      {/* 新增弹窗 */}
      <Dialog open={newDocDialog} onOpenChange={setNewDocDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>新增知识</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium">知识标题 *</label>
              <Input
                value={newForm.title}
                onChange={(e) => setNewForm({ ...newForm, title: e.target.value })}
                placeholder="请输入知识标题"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">分类</label>
              <Select 
                value={newForm.category || '未分类'} 
                onValueChange={(value) => setNewForm({ ...newForm, category: value })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="请选择分类" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="未分类">未分类</SelectItem>
                  {renderCategoryOptions(categories)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">标签</label>
              <Input
                value={newForm.tags}
                onChange={(e) => setNewForm({ ...newForm, tags: e.target.value })}
                placeholder="请输入标签，多个标签用逗号分隔"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">内容</label>
              <textarea
                value={newForm.content}
                onChange={(e) => setNewForm({ ...newForm, content: e.target.value })}
                placeholder="请输入知识内容"
                rows={6}
                className="mt-1 w-full px-3 py-2 border rounded-md text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewDocDialog(false)}>取消</Button>
            <Button onClick={handleCreate} className="bg-orange-500 hover:bg-orange-600">保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 编辑弹窗 */}
      <Dialog open={editDocDialog} onOpenChange={setEditDocDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>编辑知识</DialogTitle>
          </DialogHeader>
          {editForm && (
            <div className="space-y-4 py-4">
              <div>
                <label className="text-sm font-medium">知识标题 *</label>
                <Input
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">分类</label>
                  <Select 
                    value={editForm.category} 
                    onValueChange={(value) => setEditForm({ ...editForm, category: value })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="请选择分类" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="未分类">未分类</SelectItem>
                      {renderCategoryOptions(categories)}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-400 mt-1">提示：可在此更改知识所属分类</p>
                </div>
                <div>
                  <label className="text-sm font-medium">标签</label>
                  <Input
                    value={editForm.tags || ''}
                    onChange={(e) => setEditForm({ ...editForm, tags: e.target.value })}
                    className="mt-1"
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <Checkbox
                    checked={editForm.is_top}
                    onCheckedChange={(v) => setEditForm({ ...editForm, is_top: !!v })}
                  />
                  <span className="text-sm">置顶</span>
                </label>
                <label className="flex items-center gap-2">
                  <Checkbox
                    checked={editForm.is_recommend}
                    onCheckedChange={(v) => setEditForm({ ...editForm, is_recommend: !!v })}
                  />
                  <span className="text-sm">推荐</span>
                </label>
                <label className="flex items-center gap-2">
                  <Checkbox
                    checked={editForm.is_active}
                    onCheckedChange={(v) => setEditForm({ ...editForm, is_active: !!v })}
                  />
                  <span className="text-sm">启用</span>
                </label>
              </div>
              <div>
                <label className="text-sm font-medium">内容</label>
                <textarea
                  value={editForm.content}
                  onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                  rows={6}
                  className="mt-1 w-full px-3 py-2 border rounded-md text-sm"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDocDialog(false)}>取消</Button>
            <Button onClick={handleUpdate} className="bg-orange-500 hover:bg-orange-600">保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认弹窗 */}
      <Dialog open={deleteDialog} onOpenChange={setDeleteDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>确定要删除这篇知识吗？此操作无法撤销。</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialog(false)}>取消</Button>
            <Button variant="destructive" onClick={handleDelete}>删除</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 批量删除确认弹窗 */}
      <Dialog open={batchDeleteDialog} onOpenChange={setBatchDeleteDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>确认批量删除</DialogTitle>
            <DialogDescription>确定要删除选中的 {selectedCount} 篇知识吗？此操作无法撤销。</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBatchDeleteDialog(false)}>取消</Button>
            <Button variant="destructive" onClick={handleBatchDelete}>确认删除</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 批量修改分类弹窗 */}
      <Dialog open={batchCategoryDialog} onOpenChange={setBatchCategoryDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>批量修改分类</DialogTitle>
            <DialogDescription>将选中的 {selectedCount} 篇知识移动到指定分类</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <label className="text-sm font-medium mb-2 block">选择目标分类</label>
            <Select value={batchCategoryValue} onValueChange={setBatchCategoryValue}>
              <SelectTrigger>
                <SelectValue placeholder="请选择分类" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="未分类">未分类</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.name}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setBatchCategoryDialog(false); setBatchCategoryValue(''); }}>取消</Button>
            <Button className="bg-orange-500 hover:bg-orange-600" onClick={handleBatchCategory}>确认修改</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 分类设置弹窗 */}
      <Dialog open={categoryDialog} onOpenChange={setCategoryDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>分类设置</DialogTitle>
            <DialogDescription>最多支持创建2层子分类。点击分类右侧的 + 按钮添加子分类。</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="flex gap-2 mb-4">
              <Input
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="输入新分类名称"
                onKeyDown={(e) => e.key === 'Enter' && handleCreateCategory()}
              />
              <Button onClick={handleCreateCategory} className="bg-orange-500 hover:bg-orange-600">添加一级分类</Button>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {categories.map(cat => (
                <CategoryItem 
                  key={cat.id} 
                  category={cat} 
                  level={0}
                  onDelete={handleDeleteCategory}
                  onCreate={async (parentId, name) => {
                    if (!name.trim()) return;
                    try {
                      const res = await fetch('/api/documents/categories', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name, parent_id: parentId }),
                      });
                      if (res.ok) {
                        loadCategories();
                      }
                    } catch (err) {
                      console.error('Create subcategory error:', err);
                    }
                  }}
                />
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setCategoryDialog(false)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// 子分类组件
function CategoryItem({ 
  category, 
  level, 
  onDelete, 
  onCreate 
}: { 
  category: Category; 
  level: number; 
  onDelete: (id: number) => void; 
  onCreate: (parentId: number, name: string) => void;
}) {
  const [showInput, setShowInput] = useState(false);
  const [subName, setSubName] = useState('');
  const [expanded, setExpanded] = useState(true);
  const canAddChild = level < 2; // 最多2层

  const handleAddSub = () => {
    if (subName.trim()) {
      onCreate(category.id, subName.trim());
      setSubName('');
      setShowInput(false);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-2 p-2 bg-gray-50 rounded">
        {category.children && category.children.length > 0 && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-gray-400 hover:text-gray-600 w-5"
          >
            {expanded ? '▼' : '▶'}
          </button>
        )}
        {level > 0 && <span className="text-gray-300">├─</span>}
        <span className="flex-1 truncate">{category.name}</span>
        {canAddChild && (
          <button
            onClick={() => setShowInput(!showInput)}
            className="text-gray-400 hover:text-orange-500 px-2"
            title="添加子分类"
          >
            +
          </button>
        )}
        <button
          onClick={() => onDelete(category.id)}
          className="text-gray-400 hover:text-red-500 px-2"
          title="删除分类"
        >
          ×
        </button>
      </div>
      
      {/* 添加子分类输入框 */}
      {showInput && canAddChild && (
        <div className="flex gap-2 ml-8 mt-1 mb-1">
          <Input
            value={subName}
            onChange={(e) => setSubName(e.target.value)}
            placeholder={`添加子分类到 "${category.name}"`}
            onKeyDown={(e) => e.key === 'Enter' && handleAddSub()}
            className="text-sm"
          />
          <Button size="sm" onClick={handleAddSub}>添加</Button>
          <Button size="sm" variant="outline" onClick={() => { setShowInput(false); setSubName(''); }}>取消</Button>
        </div>
      )}
      
      {/* 子分类列表 */}
      {expanded && category.children && category.children.length > 0 && (
        <div className="ml-4">
          {category.children.map(child => (
            <CategoryItem 
              key={child.id} 
              category={child} 
              level={level + 1}
              onDelete={onDelete}
              onCreate={onCreate}
            />
          ))}
        </div>
      )}
    </div>
  );
}
