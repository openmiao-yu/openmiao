'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { 
  Plus, Edit, Trash2, Search, FileText, ArrowLeft, 
  Upload, Loader2, BookOpen, File, X, CheckCircle2, 
  AlertCircle, UploadCloud, FileUp, FileText as FileTextIcon,
  Users, MessageSquare
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Document {
  id: number;
  title: string;
  content: string;
  category: string;
  created_at: string;
  updated_at: string | null;
}

interface UploadResult {
  id: number;
  title: string;
  category: string;
  file_name: string;
  content_length: number;
  created_at: string;
}

const DEFAULT_CATEGORIES = ['培训课程', '常见问题', '操作指南', '政策制度', '其他'];

// 支持的文件类型
const ACCEPTED_TYPES = '.pdf,.doc,.docx,.xls,.xlsx,.txt';

// 扩展名到 MIME 的映射
const EXT_TO_MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.txt': 'text/plain',
};

// 从文件名获取扩展名
function getFileExtension(filename: string): string {
  const match = filename.match(/\.[^.]+$/);
  return match ? match[0].toLowerCase() : '';
}

// 验证文件扩展名是否支持
function isValidExtension(filename: string): boolean {
  const ext = getFileExtension(filename);
  return ACCEPTED_TYPES.includes(ext);
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

export function KnowledgeBaseAdmin() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<Document | null>(null);
  const [formData, setFormData] = useState({ title: '', content: '', category: '其他' });
  const [submitting, setSubmitting] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [stats, setStats] = useState({ total: 0, categories: 0 });

  // 文件上传相关状态
  const [uploadTab, setUploadTab] = useState('upload');
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/documents');
      const data = await res.json();
      if (data.data) {
        setDocuments(data.data);
        const categories = new Set(data.data.map((d: Document) => d.category));
        setStats({ total: data.data.length, categories: categories.size });
      }
    } catch (error) {
      console.error('Failed to load documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredDocs = documents.filter(doc => {
    const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          doc.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || doc.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const allCategories = [...new Set([...DEFAULT_CATEGORIES, ...documents.map(d => d.category)])];

  const openCreateDialog = () => {
    setEditingDoc(null);
    setFormData({ title: '', content: '', category: '其他' });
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
      const url = editingDoc ? '/api/documents' : '/api/documents';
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
      }
    } catch (error) {
      console.error('Failed to save document:', error);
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
      }
    } catch (error) {
      console.error('Failed to delete document:', error);
    }
  };

  // 文件上传处理
  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const validateFile = (file: File): string | null => {
    // 检查扩展名（主要方式）
    if (!isValidExtension(file.name)) {
      return `不支持的文件类型\n支持的格式：PDF、Word (.doc/.docx)、Excel (.xls/.xlsx)、文本文件 (.txt)`;
    }
    // 100MB 限制
    if (file.size > 100 * 1024 * 1024) {
      return '文件大小不能超过 100MB';
    }
    return null;
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const error = validateFile(file);
      if (error) {
        setUploadError(error);
        setSelectedFile(null);
      } else {
        setSelectedFile(file);
        setUploadError(null);
      }
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const error = validateFile(file);
      if (error) {
        setUploadError(error);
        setSelectedFile(null);
      } else {
        setSelectedFile(file);
        setUploadError(null);
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setUploadProgress(0);
    setUploadError(null);
    setUploadResult(null);

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('title', selectedFile.name.replace(/\.[^/.]+$/, ''));
    formData.append('category', '文档上传');

    try {
      // 模拟进度（因为 fetch 不支持进度）
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);

      const data = await res.json();

      if (res.ok && data.success) {
        setUploadProgress(100);
        setUploadResult(data.data);
        await loadDocuments();
        
        // 3秒后清除结果
        setTimeout(() => {
          setUploadResult(null);
          setSelectedFile(null);
        }, 3000);
      } else {
        setUploadError(data.error || '上传失败');
      }
    } catch (error) {
      console.error('Upload error:', error);
      setUploadError('网络错误，请重试');
    } finally {
      setIsUploading(false);
    }
  };

  const clearSelection = () => {
    setSelectedFile(null);
    setUploadError(null);
    setUploadResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => window.location.href = '/'}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <BookOpen className="w-6 h-6 text-blue-600" />
              <h1 className="text-xl font-semibold">管理后台</h1>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => window.location.href = '/admin/prompts'}>
                <MessageSquare className="w-4 h-4 mr-2" />
                提示词
              </Button>
              <Button variant="outline" onClick={() => window.location.href = '/admin/users'}>
                <Users className="w-4 h-4 mr-2" />
                用户管理
              </Button>
              <Button onClick={openCreateDialog}>
                <Plus className="w-4 h-4 mr-2" />
                添加文档
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 上传区域 */}
        <Card className="mb-8 border-2 border-dashed border-blue-200 bg-blue-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UploadCloud className="w-5 h-5 text-blue-600" />
              快速上传文档
            </CardTitle>
            <CardDescription>
              支持 PDF、Word、Excel、文本格式，系统将自动提取内容
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={uploadTab} onValueChange={setUploadTab}>
              <TabsList className="mb-4">
                <TabsTrigger value="upload">上传文件</TabsTrigger>
                <TabsTrigger value="manual">手动输入</TabsTrigger>
              </TabsList>

              {/* 文件上传标签 */}
              <TabsContent value="upload">
                <div
                  className={cn(
                    "relative border-2 border-dashed rounded-lg p-8 text-center transition-colors",
                    dragActive ? "border-blue-500 bg-blue-100/50" : "border-gray-300",
                    selectedFile ? "border-green-500 bg-green-50/50" : ""
                  )}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ACCEPTED_TYPES}
                    onChange={handleFileSelect}
                    className="hidden"
                  />

                  {selectedFile ? (
                    // 已选择文件
                    <div className="space-y-4">
                      <div className="flex items-center justify-center gap-4">
                        <File className="w-12 h-12 text-blue-500" />
                        <div className="text-left">
                          <p className="font-medium">{selectedFile.name}</p>
                          <p className="text-sm text-gray-500">{formatFileSize(selectedFile.size)}</p>
                        </div>
                        <Button variant="ghost" size="icon" onClick={clearSelection}>
                          <X className="w-4 h-4" />
                        </Button>
                      </div>

                      {uploadResult ? (
                        // 上传成功
                        <div className="flex items-center justify-center gap-2 text-green-600">
                          <CheckCircle2 className="w-5 h-5" />
                          <span>上传成功！文档「{uploadResult.title}」已添加到知识库</span>
                        </div>
                      ) : (
                        // 上传按钮
                        <Button 
                          onClick={handleUpload} 
                          disabled={isUploading}
                          className="w-full max-w-xs"
                        >
                          {isUploading ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              正在解析并上传...
                            </>
                          ) : (
                            <>
                              <Upload className="w-4 h-4 mr-2" />
                              上传并解析
                            </>
                          )}
                        </Button>
                      )}

                      {isUploading && (
                        <Progress value={uploadProgress} className="max-w-xs mx-auto" />
                      )}

                      {uploadError && (
                        <div className="flex items-center justify-center gap-2 text-red-600 text-sm">
                          <AlertCircle className="w-4 h-4" />
                          {uploadError}
                        </div>
                      )}
                    </div>
                  ) : (
                    // 选择文件
                    <div className="space-y-4">
                      <FileUp className="w-12 h-12 mx-auto text-gray-400" />
                      <div>
                        <p className="text-gray-600 mb-2">将文件拖拽到此处，或</p>
                        <Button 
                          variant="outline" 
                          onClick={() => fileInputRef.current?.click()}
                        >
                          选择文件
                        </Button>
                      </div>
                      <div className="flex items-center justify-center gap-4 text-xs text-gray-400">
                        <span className="flex items-center gap-1">
                          <FileTextIcon className="w-3 h-3" /> PDF
                        </span>
                        <span className="flex items-center gap-1">
                          <FileTextIcon className="w-3 h-3" /> Word
                        </span>
                        <span className="flex items-center gap-1">
                          <FileTextIcon className="w-3 h-3" /> Excel
                        </span>
                        <span className="flex items-center gap-1">
                          <FileTextIcon className="w-3 h-3" /> TXT
                        </span>
                      </div>
                      {uploadError && (
                        <div className="flex items-center justify-center gap-2 text-red-600 text-sm">
                          <AlertCircle className="w-4 h-4" />
                          {uploadError}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* 手动输入标签 */}
              <TabsContent value="manual">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">标题</label>
                      <Input
                        placeholder="请输入文档标题"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">分类</label>
                      <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {allCategories.map(cat => (
                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">内容</label>
                    <Textarea
                      placeholder="请输入文档内容..."
                      value={formData.content}
                      onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                      className="min-h-[150px]"
                    />
                    <p className="text-xs text-gray-500">
                      提示：内容越详细，AI 回答越准确
                    </p>
                  </div>
                  <Button 
                    onClick={handleSubmit} 
                    disabled={submitting || !formData.title.trim() || !formData.content.trim()}
                    className="w-full"
                  >
                    {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    添加到知识库
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* 统计卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">文档总数</CardTitle>
              <FileText className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">分类数量</CardTitle>
              <BookOpen className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.categories}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">最近更新</CardTitle>
              <Upload className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-lg font-semibold">
                {documents.length > 0 
                  ? new Date(documents[0]?.updated_at || documents[0]?.created_at).toLocaleDateString('zh-CN')
                  : '-'
                }
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 搜索和筛选 */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="搜索文档标题或内容..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="选择分类" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部分类</SelectItem>
                  {allCategories.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* 文档列表 */}
        <Card>
          <CardHeader>
            <CardTitle>文档列表</CardTitle>
            <CardDescription>
              共 {filteredDocs.length} 篇文档
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
              </div>
            ) : filteredDocs.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>暂无文档</p>
                <Button variant="outline" className="mt-4" onClick={() => setUploadTab('upload')}>
                  <Upload className="w-4 h-4 mr-2" />
                  上传第一篇文档
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[300px]">标题</TableHead>
                    <TableHead>分类</TableHead>
                    <TableHead>内容预览</TableHead>
                    <TableHead className="w-[180px]">更新时间</TableHead>
                    <TableHead className="w-[120px]">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDocs.map(doc => (
                    <TableRow key={doc.id}>
                      <TableCell className="font-medium">{doc.title}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{doc.category}</Badge>
                      </TableCell>
                      <TableCell className="text-gray-500 truncate max-w-xs">
                        {doc.content.slice(0, 50)}...
                      </TableCell>
                      <TableCell className="text-gray-500 text-sm">
                        {new Date(doc.updated_at || doc.created_at).toLocaleDateString('zh-CN')}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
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
          </CardContent>
        </Card>
      </main>

      {/* 编辑弹窗 */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>编辑文档</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">标题</label>
              <Input
                placeholder="请输入文档标题"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">分类</label>
              <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {allCategories.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">内容</label>
              <Textarea
                placeholder="请输入文档内容..."
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                className="min-h-[200px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>取消</Button>
            <Button onClick={handleSubmit} disabled={submitting || !formData.title.trim() || !formData.content.trim()}>
              {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              保存修改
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
