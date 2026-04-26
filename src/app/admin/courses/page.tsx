'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Plus, Upload, FileText, Edit, Trash2, Eye, EyeOff, 
  Search, Download, Copy, Check, Loader2, Table, 
  BookOpen, User, Award, FileUp
} from 'lucide-react';
import Link from 'next/link';

interface Course {
  id: number;
  course_name: string;
  course_code: string;
  course_description?: string;
  course_intro?: string;
  category?: string;
  city?: string;
  start_date?: string;
  end_date?: string;
  days?: number;
  price?: number;
  price_unit?: string;
  instructor?: string;
  instructor_title?: string;
  instructor_intro?: string;
  target_audience?: string;
  benefits?: string;
  outline?: string;
  keywords?: string;
  thumbnail_url?: string;
  contact_phone?: string;
  contact_email?: string;
  schedule_info?: string;
  slug?: string;
  is_published: boolean;
  is_featured: boolean;
  view_count: number;
  created_at: string;
}

export default function CourseAdminPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Partial<Course>>({});
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importResult, setImportResult] = useState<any>(null);

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    try {
      const res = await fetch('/api/courses?page=1&pageSize=100');
      const data = await res.json();
      if (data.data) {
        setCourses(data.data);
      }
    } catch (error) {
      console.error('Failed to load courses:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const method = editingCourse.id ? 'PUT' : 'POST';
      const url = editingCourse.id ? `/api/courses/${editingCourse.id}` : '/api/courses';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingCourse),
      });
      
      if (res.ok) {
        setEditDialogOpen(false);
        loadCourses();
        setEditingCourse({});
      }
    } catch (error) {
      console.error('Failed to save:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这门课程吗？')) return;
    
    try {
      await fetch(`/api/courses/${id}`, { method: 'DELETE' });
      loadCourses();
    } catch (error) {
      console.error('Failed to delete:', error);
    }
  };

  const handleTogglePublish = async (course: Course) => {
    try {
      await fetch(`/api/courses/${course.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_published: !course.is_published }),
      });
      loadCourses();
    } catch (error) {
      console.error('Failed to toggle publish:', error);
    }
  };

  const handleImport = async () => {
    if (!selectedFile) {
      alert('请选择要导入的文件');
      return;
    }

    setImporting(true);
    setImportResult(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('type', 'course');

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      
      if (data.success && data.course) {
        setImportResult({
          success: true,
          course: data.course,
        });
        // 自动填充编辑表单
        setEditingCourse(data.course);
        setImportDialogOpen(false);
        setEditDialogOpen(true);
      } else {
        setImportResult({
          success: false,
          error: data.error || '导入失败',
        });
      }
    } catch (error) {
      setImportResult({
        success: false,
        error: '导入失败',
      });
    } finally {
      setImporting(false);
    }
  };

  const copyCourseUrl = (course: Course) => {
    const url = `${window.location.origin}/courses/${course.slug || course.id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(course.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredCourses = courses.filter(c => 
    c.course_name?.includes(searchKeyword) ||
    c.course_code?.includes(searchKeyword) ||
    c.category?.includes(searchKeyword) ||
    c.city?.includes(searchKeyword)
  );

  return (
    <div className="container mx-auto py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">课程管理</h1>
        <div className="flex gap-2">
          <Button onClick={() => setImportDialogOpen(true)} variant="outline">
            <Upload className="w-4 h-4 mr-2" />
            导入课程
          </Button>
          <Button onClick={() => {
            setEditingCourse({
              is_published: false,
              is_featured: false,
              price_unit: '元/人',
            });
            setEditDialogOpen(true);
          }}>
            <Plus className="w-4 h-4 mr-2" />
            添加课程
          </Button>
        </div>
      </div>

      {/* 搜索框 */}
      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="搜索课程名称、编号、类别、城市..."
            value={searchKeyword}
            onChange={e => setSearchKeyword(e.target.value)}
            className="pl-10 max-w-md"
          />
        </div>
      </div>

      {/* 课程列表 */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">课程编号</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">课程名称</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">类别</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">城市</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">价格</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">状态</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">浏览</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                      加载中...
                    </td>
                  </tr>
                ) : filteredCourses.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                      暂无课程
                    </td>
                  </tr>
                ) : (
                  filteredCourses.map(course => (
                    <tr key={course.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm">
                        <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                          {course.course_code}
                        </code>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{course.course_name}</div>
                        {course.start_date && (
                          <div className="text-xs text-gray-500 mt-1">
                            {course.start_date} ~ {course.end_date}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {course.category || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {course.city || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {course.price ? (
                          <span className="text-orange-600 font-medium">
                            ¥{course.price}{course.price_unit}
                          </span>
                        ) : '-'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <Badge variant={course.is_published ? 'default' : 'secondary'}>
                            {course.is_published ? '已发布' : '草稿'}
                          </Badge>
                          {course.is_featured && (
                            <Badge variant="outline" className="text-yellow-600 border-yellow-600">
                              精选
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {course.view_count || 0}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => copyCourseUrl(course)}
                            title="复制链接"
                          >
                            {copiedId === course.id ? (
                              <Check className="w-4 h-4 text-green-600" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </Button>
                          {course.slug && (
                            <Button variant="ghost" size="icon" asChild title="预览">
                              <Link href={`/courses/${course.slug}`} target="_blank">
                                <Eye className="w-4 h-4" />
                              </Link>
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleTogglePublish(course)}
                            title={course.is_published ? '取消发布' : '发布'}
                          >
                            {course.is_published ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditingCourse(course);
                              setEditDialogOpen(true);
                            }}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(course.id)}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* 编辑课程对话框 */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingCourse.id ? '编辑课程' : '添加课程'}
            </DialogTitle>
          </DialogHeader>
          
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="basic">基本信息</TabsTrigger>
              <TabsTrigger value="content">课程内容</TabsTrigger>
              <TabsTrigger value="instructor">讲师介绍</TabsTrigger>
              <TabsTrigger value="settings">其他设置</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>课程编号</Label>
                  <Input
                    value={editingCourse.course_code || ''}
                    onChange={e => setEditingCourse({...editingCourse, course_code: e.target.value})}
                    placeholder="如 MKT060578"
                  />
                </div>
                <div>
                  <Label>课程名称 *</Label>
                  <Input
                    value={editingCourse.course_name || ''}
                    onChange={e => setEditingCourse({...editingCourse, course_name: e.target.value})}
                    placeholder="课程全称"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>所属类别</Label>
                  <Input
                    value={editingCourse.category || ''}
                    onChange={e => setEditingCourse({...editingCourse, category: e.target.value})}
                    placeholder="如 采购管理培训"
                  />
                </div>
                <div>
                  <Label>授课城市</Label>
                  <Input
                    value={editingCourse.city || ''}
                    onChange={e => setEditingCourse({...editingCourse, city: e.target.value})}
                    placeholder="如 深圳"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>开课日期</Label>
                  <Input
                    type="date"
                    value={editingCourse.start_date || ''}
                    onChange={e => setEditingCourse({...editingCourse, start_date: e.target.value})}
                  />
                </div>
                <div>
                  <Label>结束日期</Label>
                  <Input
                    type="date"
                    value={editingCourse.end_date || ''}
                    onChange={e => setEditingCourse({...editingCourse, end_date: e.target.value})}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>课程价格</Label>
                  <Input
                    type="number"
                    value={editingCourse.price || ''}
                    onChange={e => setEditingCourse({...editingCourse, price: parseFloat(e.target.value)})}
                    placeholder="0"
                  />
                </div>
                <div>
                  <Label>价格单位</Label>
                  <Input
                    value={editingCourse.price_unit || '元/人'}
                    onChange={e => setEditingCourse({...editingCourse, price_unit: e.target.value})}
                    placeholder="如 元/人"
                  />
                </div>
              </div>

              <div>
                <Label>课程简介</Label>
                <Textarea
                  value={editingCourse.course_intro || ''}
                  onChange={e => setEditingCourse({...editingCourse, course_intro: e.target.value})}
                  placeholder="简要介绍课程"
                  rows={3}
                />
              </div>

              <div>
                <Label>课程关键字（SEO）</Label>
                <Input
                  value={editingCourse.keywords || ''}
                  onChange={e => setEditingCourse({...editingCourse, keywords: e.target.value})}
                  placeholder="用逗号分隔，如 深圳采购培训,招投标管理"
                />
              </div>
            </TabsContent>

            <TabsContent value="content" className="space-y-4">
              <div>
                <Label>培训收益</Label>
                <Textarea
                  value={editingCourse.benefits || ''}
                  onChange={e => setEditingCourse({...editingCourse, benefits: e.target.value})}
                  placeholder="每行一条收益，如：
1.了解招投标商务谈判的特点与基本原则
2.掌握采购招标全流程"
                  rows={6}
                />
              </div>

              <div>
                <Label>培训对象</Label>
                <Textarea
                  value={editingCourse.target_audience || ''}
                  onChange={e => setEditingCourse({...editingCourse, target_audience: e.target.value})}
                  placeholder="描述培训对象"
                  rows={3}
                />
              </div>

              <div>
                <Label>课程大纲</Label>
                <Textarea
                  value={editingCourse.outline || ''}
                  onChange={e => setEditingCourse({...editingCourse, outline: e.target.value})}
                  placeholder="课程大纲内容，支持富文本格式"
                  rows={12}
                />
              </div>
            </TabsContent>

            <TabsContent value="instructor" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>讲师姓名</Label>
                  <Input
                    value={editingCourse.instructor || ''}
                    onChange={e => setEditingCourse({...editingCourse, instructor: e.target.value})}
                    placeholder="讲师姓名"
                  />
                </div>
                <div>
                  <Label>讲师头衔</Label>
                  <Input
                    value={editingCourse.instructor_title || ''}
                    onChange={e => setEditingCourse({...editingCourse, instructor_title: e.target.value})}
                    placeholder="如 清华大学MBA"
                  />
                </div>
              </div>

              <div>
                <Label>讲师介绍</Label>
                <Textarea
                  value={editingCourse.instructor_intro || ''}
                  onChange={e => setEditingCourse({...editingCourse, instructor_intro: e.target.value})}
                  placeholder="讲师的详细介绍"
                  rows={10}
                />
              </div>
            </TabsContent>

            <TabsContent value="settings" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>URL别名（英文）</Label>
                  <Input
                    value={editingCourse.slug || ''}
                    onChange={e => setEditingCourse({...editingCourse, slug: e.target.value.toLowerCase().replace(/\s+/g, '-')})}
                    placeholder="如 contract-management"
                  />
                </div>
                <div>
                  <Label>缩略图URL</Label>
                  <Input
                    value={editingCourse.thumbnail_url || ''}
                    onChange={e => setEditingCourse({...editingCourse, thumbnail_url: e.target.value})}
                    placeholder="课程封面图片URL"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>联系电话</Label>
                  <Input
                    value={editingCourse.contact_phone || ''}
                    onChange={e => setEditingCourse({...editingCourse, contact_phone: e.target.value})}
                    placeholder="400-xxx-xxx"
                  />
                </div>
                <div>
                  <Label>联系邮箱</Label>
                  <Input
                    value={editingCourse.contact_email || ''}
                    onChange={e => setEditingCourse({...editingCourse, contact_email: e.target.value})}
                    placeholder="xxx@example.com"
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingCourse.is_published || false}
                    onChange={e => setEditingCourse({...editingCourse, is_published: e.target.checked})}
                    className="w-4 h-4"
                  />
                  <span>发布课程</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingCourse.is_featured || false}
                    onChange={e => setEditingCourse({...editingCourse, is_featured: e.target.checked})}
                    className="w-4 h-4"
                  />
                  <span>设为精选</span>
                </label>
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 导入课程对话框 */}
      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>导入课程</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <FileUp className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-600 mb-4">
                支持 Word (.docx) 或 PDF (.pdf) 文件
              </p>
              <input
                type="file"
                id="course-file"
                accept=".docx,.pdf"
                onChange={e => setSelectedFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <Button variant="outline" onClick={() => document.getElementById('course-file')?.click()}>
                <Upload className="w-4 h-4 mr-2" />
                选择文件
              </Button>
              {selectedFile && (
                <p className="mt-2 text-sm text-gray-600">
                  已选择: {selectedFile.name}
                </p>
              )}
            </div>

            {importResult && (
              <div className={`p-4 rounded-lg ${importResult.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
                {importResult.success ? (
                  <>
                    <p className="font-medium">导入成功！</p>
                    <p className="text-sm mt-1">课程 "{importResult.course.course_name}" 已导入</p>
                  </>
                ) : (
                  <>
                    <p className="font-medium">导入失败</p>
                    <p className="text-sm mt-1">{importResult.error}</p>
                  </>
                )}
              </div>
            )}

            <div className="text-sm text-gray-500">
              <p className="font-medium mb-2">导入说明：</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Word 文件建议包含：课程名称、培训收益、培训对象、课程大纲、讲师介绍</li>
                <li>PDF 文件同上</li>
                <li>导入后会自动解析内容，您可以在表单中调整</li>
              </ul>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setImportDialogOpen(false)}>
              关闭
            </Button>
            <Button onClick={handleImport} disabled={!selectedFile || importing}>
              {importing && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              开始导入
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
