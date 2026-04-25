'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Plus, Edit, Trash2, History, Eye, EyeOff, Check, Loader2, Clock, User, MessageSquare, Eye as PreviewIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { RichTextPreview, RichTextEditorComponent } from '@/components/ui/rich-text-editor';

interface PromptVersion {
  id: number;
  version: number;
  content: string;
  change_log: string;
  created_at: string;
  editor?: { id: number; nickname: string };
}

interface PromptTemplate {
  id: number;
  name: string;
  description: string | null;
  content: string;
  version: number;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
  creator?: { id: number; nickname: string };
  versions?: PromptVersion[];
}

const DEFAULT_PROMPT = `你是一个专业的培训行业客服助手。请根据提供的知识库内容，准确、专业地回答用户的问题。

回答要求：
1. 如果知识库中有相关信息，请基于知识库内容回答
2. 如果知识库中没有相关信息，请诚实告知用户，并建议他们咨询相关专业人士
3. 回答要专业、友好、有耐心
4. 如果需要更多细节，可以请用户补充说明`;

export default function PromptsAdminPage() {
  const [prompts, setPrompts] = useState<PromptTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isVersionDialogOpen, setIsVersionDialogOpen] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<PromptTemplate | null>(null);
  const [selectedPrompt, setSelectedPrompt] = useState<PromptTemplate | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '', content: '', change_log: '' });
  const [submitting, setSubmitting] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  useEffect(() => {
    loadPrompts();
  }, []);

  const loadPrompts = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/prompts');
      const data = await res.json();
      if (data.data) {
        setPrompts(data.data);
      }
    } catch (error) {
      console.error('Failed to load prompts:', error);
    } finally {
      setLoading(false);
    }
  };

  const openCreateDialog = () => {
    setEditingPrompt(null);
    setFormData({ name: '', description: '', content: DEFAULT_PROMPT, change_log: '' });
    setIsDialogOpen(true);
  };

  const openEditDialog = (prompt: PromptTemplate) => {
    setEditingPrompt(prompt);
    setFormData({ 
      name: prompt.name, 
      description: prompt.description || '', 
      content: prompt.content,
      change_log: '' 
    });
    setIsDialogOpen(true);
  };

  const openVersionDialog = async (prompt: PromptTemplate) => {
    setSelectedPrompt(prompt);
    // 获取完整版本信息
    try {
      const res = await fetch(`/api/prompts/${prompt.id}`);
      const data = await res.json();
      if (data.data) {
        setSelectedPrompt(data.data);
      }
    } catch (error) {
      console.error('Failed to load versions:', error);
    }
    setIsVersionDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name.trim() || !formData.content.trim()) return;

    try {
      setSubmitting(true);
      
      if (editingPrompt) {
        // 更新
        const res = await fetch(`/api/prompts/${editingPrompt.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formData.name,
            description: formData.description,
            content: formData.content,
            change_log: formData.change_log || '版本更新',
          }),
        });
        
        if (!res.ok) throw new Error('更新失败');
      } else {
        // 创建
        const res = await fetch('/api/prompts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formData.name,
            description: formData.description,
            content: formData.content,
          }),
        });
        
        if (!res.ok) throw new Error('创建失败');
      }

      await loadPrompts();
      setIsDialogOpen(false);
    } catch (error) {
      console.error('Failed to save prompt:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (prompt: PromptTemplate) => {
    try {
      await fetch(`/api/prompts/${prompt.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: prompt.content,
          is_active: !prompt.is_active,
        }),
      });
      await loadPrompts();
    } catch (error) {
      console.error('Failed to toggle active:', error);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      const res = await fetch(`/api/prompts/${deleteId}`, { method: 'DELETE' });
      if (res.ok) {
        await loadPrompts();
        setDeleteId(null);
      }
    } catch (error) {
      console.error('Failed to delete prompt:', error);
    }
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
              <MessageSquare className="w-6 h-6 text-blue-600" />
              <h1 className="text-xl font-semibold">提示词管理</h1>
            </div>
            <Button onClick={openCreateDialog}>
              <Plus className="w-4 h-4 mr-2" />
              新建提示词
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 说明卡片 */}
        <Card className="mb-6 bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <h3 className="font-medium text-blue-900 mb-2">提示词说明</h3>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• 提示词用于控制 AI 客服的回答风格和行为</li>
              <li>• 每次修改提示词都会自动保存历史版本</li>
              <li>• 只有启用的提示词才会被实际使用</li>
              <li>• 支持添加变量占位符，如 {"{{knowledge}}"}，系统会自动替换为相关知识库内容</li>
            </ul>
          </CardContent>
        </Card>

        {/* 提示词列表 */}
        <Card>
          <CardHeader>
            <CardTitle>提示词列表</CardTitle>
            <CardDescription>
              共 {prompts.length} 个提示词模板
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
              </div>
            ) : prompts.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <MessageSquare className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>暂无提示词</p>
                <Button variant="outline" className="mt-4" onClick={openCreateDialog}>
                  <Plus className="w-4 h-4 mr-2" />
                  创建第一个提示词
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[200px]">名称</TableHead>
                    <TableHead>描述</TableHead>
                    <TableHead className="w-[80px]">版本</TableHead>
                    <TableHead className="w-[100px]">状态</TableHead>
                    <TableHead className="w-[150px]">更新时间</TableHead>
                    <TableHead className="w-[180px]">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {prompts.map(prompt => (
                    <TableRow key={prompt.id}>
                      <TableCell className="font-medium">{prompt.name}</TableCell>
                      <TableCell className="text-gray-500 truncate max-w-xs">
                        {prompt.description || '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">v{prompt.version}</Badge>
                      </TableCell>
                      <TableCell>
                        {prompt.is_active ? (
                          <Badge className="bg-green-100 text-green-700">已启用</Badge>
                        ) : (
                          <Badge variant="secondary">已禁用</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-gray-500 text-sm">
                        {prompt.updated_at 
                          ? new Date(prompt.updated_at).toLocaleDateString('zh-CN')
                          : new Date(prompt.created_at).toLocaleDateString('zh-CN')
                        }
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => openEditDialog(prompt)}
                            title="编辑"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => openVersionDialog(prompt)}
                            title="版本历史"
                          >
                            <History className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => handleToggleActive(prompt)}
                            title={prompt.is_active ? '禁用' : '启用'}
                          >
                            {prompt.is_active ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4 text-green-600" />
                            )}
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => setDeleteId(prompt.id)}
                          >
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

      {/* 创建/编辑弹窗 */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPrompt ? '编辑提示词' : '新建提示词'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">名称 *</label>
                <Input
                  placeholder="如：培训客服助手"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">描述</label>
                <Input
                  placeholder="简短描述这个提示词的用途"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">
                提示词内容 * 
                <span className="text-gray-400 font-normal ml-2">
                  （支持加粗、斜体、下划线等格式）
                </span>
              </label>
              <RichTextEditorComponent
                value={formData.content}
                onChange={(value) => setFormData({ ...formData, content: value })}
                placeholder="输入 AI 提示词内容..."
              />
            </div>

            {editingPrompt && (
              <div className="space-y-2">
                <label className="text-sm font-medium">版本说明</label>
                <Input
                  placeholder="描述本次修改的内容（选填）"
                  value={formData.change_log}
                  onChange={(e) => setFormData({ ...formData, change_log: e.target.value })}
                />
              </div>
            )}

            {/* 预览 */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <PreviewIcon className="w-4 h-4 text-gray-500" />
                <label className="text-sm font-medium">格式预览</label>
              </div>
              <Card className="bg-gray-50">
                <CardContent className="p-4">
                  {formData.content ? (
                    <RichTextPreview content={formData.content} />
                  ) : (
                    <p className="text-gray-400">请输入提示词内容...</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>取消</Button>
            <Button onClick={handleSubmit} disabled={submitting || !formData.name.trim() || !formData.content.trim()}>
              {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {editingPrompt ? '保存修改' : '创建'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 版本历史弹窗 */}
      <Dialog open={isVersionDialogOpen} onOpenChange={setIsVersionDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>版本历史 - {selectedPrompt?.name}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            {selectedPrompt?.versions && selectedPrompt.versions.length > 0 ? (
              <div className="space-y-4">
                {selectedPrompt.versions.map((version, index) => (
                  <Card 
                    key={version.id} 
                    className={cn(
                      index === 0 && "border-blue-300 bg-blue-50/50"
                    )}
                  >
                    <CardHeader className="py-3 px-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Badge variant="outline">v{version.version}</Badge>
                          {index === 0 && (
                            <Badge className="bg-blue-100 text-blue-700">当前版本</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <Clock className="w-4 h-4" />
                          {new Date(version.created_at).toLocaleString('zh-CN')}
                        </div>
                      </div>
                      {version.change_log && (
                        <p className="text-sm text-gray-600 mt-2">
                          {version.change_log}
                        </p>
                      )}
                    </CardHeader>
                    <CardContent className="py-3 px-4">
                      <pre className="text-sm whitespace-pre-wrap text-gray-700 bg-white p-3 rounded border">
                        {version.content}
                      </pre>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <History className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>暂无版本记录</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* 删除确认弹窗 */}
      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
          </DialogHeader>
          <p className="py-4">确定要删除这个提示词吗？此操作无法撤销，版本历史也会一并删除。</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>取消</Button>
            <Button variant="destructive" onClick={handleDelete}>删除</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
