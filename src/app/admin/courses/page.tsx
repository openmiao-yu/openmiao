'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Home,
  BookOpen,
  Settings2,
  Plus,
  Search,
  RefreshCw,
  Edit,
  Trash2,
  Download,
  Upload,
  Loader2,
  X,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface Course {
  id: number;
  course_name: string;
  course_description?: string;
  region?: string;
  start_date?: string;
  end_date?: string;
  days?: number;
  price?: number;
  price_unit?: string;
  course_url?: string;
  instructor?: string;
  attachment_url?: string;
  created_at?: string;
  updated_at?: string;
}

interface CoursesResponse {
  success: boolean;
  data?: {
    courses: Course[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  error?: string;
}

export default function CoursesAdminPage() {
  // 状态
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  // 搜索筛选
  const [region, setRegion] = useState('');
  const [courseName, setCourseName] = useState('');
  const [searching, setSearching] = useState(false);

  // 编辑弹窗
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [formData, setFormData] = useState<Partial<Course>>({});
  const [saving, setSaving] = useState(false);

  // 删除确认
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // 新增弹窗
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newCourse, setNewCourse] = useState<Partial<Course>>({});

  // 获取课程列表
  const fetchCourses = async (resetPage = false) => {
    setLoading(true);
    try {
      const currentPage = resetPage ? 1 : page;
      const params = new URLSearchParams({
        page: currentPage.toString(),
        pageSize: pageSize.toString(),
      });
      if (region) params.append('region', region);
      if (courseName) params.append('courseName', courseName);

      const res = await fetch(`/api/courses?${params}`);
      const data: CoursesResponse = await res.json();

      if (data.success && data.data) {
        setCourses(data.data.courses);
        setTotal(data.data.total);
        setTotalPages(data.data.totalPages);
        if (resetPage) setPage(1);
      }
    } catch (error) {
      console.error('获取课程列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, [page, pageSize]);

  // 搜索
  const handleSearch = () => {
    fetchCourses(true);
  };

  // 重置
  const handleReset = () => {
    setRegion('');
    setCourseName('');
    fetchCourses(true);
  };

  // 打开编辑
  const handleEdit = (course: Course) => {
    setEditingCourse(course);
    setFormData({ ...course });
    setEditDialogOpen(true);
  };

  // 保存编辑
  const handleSaveEdit = async () => {
    if (!editingCourse) return;
    setSaving(true);
    try {
      const res = await fetch('/api/courses', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editingCourse.id, ...formData }),
      });
      const data = await res.json();
      if (data.success) {
        setEditDialogOpen(false);
        fetchCourses();
      } else {
        alert(data.error || '保存失败');
      }
    } catch (error) {
      alert('保存失败');
    } finally {
      setSaving(false);
    }
  };

  // 删除
  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      const res = await fetch(`/api/courses?id=${deletingId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setDeleteDialogOpen(false);
        setDeletingId(null);
        fetchCourses();
      } else {
        alert(data.error || '删除失败');
      }
    } catch (error) {
      alert('删除失败');
    }
  };

  // 新增
  const handleAdd = async () => {
    if (!newCourse.course_name) {
      alert('请填写课程名称');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newCourse, price_unit: '元' }),
      });
      const data = await res.json();
      if (data.success) {
        setAddDialogOpen(false);
        setNewCourse({});
        fetchCourses(true);
      } else {
        alert(data.error || '添加失败');
      }
    } catch (error) {
      alert('添加失败');
    } finally {
      setSaving(false);
    }
  };

  // 导出
  const handleExport = () => {
    const headers = ['课程名称', '地区', '开始日期', '结束日期', '天数', '价格', '价格单位', '讲师', '课程链接'];
    const rows = courses.map((c) => [
      c.course_name,
      c.region || '',
      c.start_date || '',
      c.end_date || '',
      c.days || '',
      c.price || '',
      c.price_unit || '元',
      c.instructor || '',
      c.course_url || '',
    ]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `courses_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <div className="bg-green-700 text-white">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-6">
          <Link href="/admin" className="flex items-center gap-2 hover:text-green-100">
            <Home className="w-4 h-4" />
            首页
          </Link>
          <Link href="/admin/courses" className="flex items-center gap-2 bg-green-800 px-4 py-2 rounded-md">
            <BookOpen className="w-4 h-4" />
            企业培训课程
          </Link>
          <Link href="/admin/prompts" className="flex items-center gap-2 hover:text-green-100">
            <Settings2 className="w-4 h-4" />
            提示词
          </Link>
        </div>
      </div>

      {/* 主内容 */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* 搜索筛选区 */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-end gap-4">
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium whitespace-nowrap">地区:</label>
                <Input
                  placeholder="请输入地区"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-40"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium whitespace-nowrap">课程名称:</label>
                <Input
                  placeholder="请输入课程名称"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  className="w-48"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button onClick={handleSearch} disabled={loading} className="bg-green-600 hover:bg-green-700">
                  <Search className="w-4 h-4 mr-1" />
                  查询
                </Button>
                <Button variant="outline" onClick={handleReset}>
                  重置
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 操作按钮区 */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Button onClick={() => setAddDialogOpen(true)} className="bg-green-600 hover:bg-green-700">
              <Plus className="w-4 h-4 mr-1" />
              新增
            </Button>
            <Button variant="outline" onClick={handleExport}>
              <Download className="w-4 h-4 mr-1" />
              导出
            </Button>
            <Button variant="outline" onClick={() => fetchCourses()}>
              <RefreshCw className={`w-4 h-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
              刷新
            </Button>
          </div>
        </div>

        {/* 数据表格 */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="w-12 text-center">序号</TableHead>
                    <TableHead>课程名称</TableHead>
                    <TableHead>地区</TableHead>
                    <TableHead>开始日期</TableHead>
                    <TableHead>结束日期</TableHead>
                    <TableHead className="text-center">天数</TableHead>
                    <TableHead className="text-right">价格</TableHead>
                    <TableHead>讲师</TableHead>
                    <TableHead>课程链接</TableHead>
                    <TableHead className="text-center">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto" />
                      </TableCell>
                    </TableRow>
                  ) : courses.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-8 text-gray-500">
                        暂无课程数据
                      </TableCell>
                    </TableRow>
                  ) : (
                    courses.map((course, index) => (
                      <TableRow key={course.id} className="hover:bg-gray-50">
                        <TableCell className="text-center">{(page - 1) * pageSize + index + 1}</TableCell>
                        <TableCell className="font-medium">
                          <span className="text-orange-600">《</span>
                          {course.course_name}
                          <span className="text-orange-600">》</span>
                        </TableCell>
                        <TableCell>{course.region || '-'}</TableCell>
                        <TableCell>{course.start_date || '-'}</TableCell>
                        <TableCell>{course.end_date || '-'}</TableCell>
                        <TableCell className="text-center">{course.days || '-'}</TableCell>
                        <TableCell className="text-right text-red-600 font-medium">
                          {course.price ? `¥${course.price}` : '-'}
                        </TableCell>
                        <TableCell>{course.instructor || '-'}</TableCell>
                        <TableCell>
                          {course.course_url ? (
                            <a
                              href={course.course_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline inline-flex items-center gap-1"
                            >
                              <ExternalLink className="w-3 h-3" />
                              链接
                            </a>
                          ) : (
                            '-'
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <Button
                            variant="link"
                            size="sm"
                            onClick={() => handleEdit(course)}
                            className="text-blue-600"
                          >
                            编辑
                          </Button>
                          <Button
                            variant="link"
                            size="sm"
                            onClick={() => {
                              setDeletingId(course.id);
                              setDeleteDialogOpen(true);
                            }}
                            className="text-red-600"
                          >
                            删除
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* 分页 */}
        <div className="flex items-center justify-between mt-4">
          <div className="text-sm text-gray-600">
            共 <span className="font-medium">{total}</span> 条数据
          </div>
          <div className="flex items-center gap-2">
            <Select
              value={pageSize.toString()}
              onValueChange={(v) => {
                setPageSize(parseInt(v));
                setPage(1);
              }}
            >
              <SelectTrigger className="w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10条/页</SelectItem>
                <SelectItem value="20">20条/页</SelectItem>
                <SelectItem value="50">50条/页</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="px-2">
              第 <span className="font-medium">{page}</span> / {totalPages} 页
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* 编辑弹窗 */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>编辑课程</DialogTitle>
            <DialogDescription>修改课程信息</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="col-span-2">
              <label className="text-sm font-medium">课程名称 *</label>
              <Input
                value={formData.course_name || ''}
                onChange={(e) => setFormData({ ...formData, course_name: e.target.value })}
                placeholder="请输入课程名称"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">地区</label>
              <Input
                value={formData.region || ''}
                onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                placeholder="如：上海"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">讲师</label>
              <Input
                value={formData.instructor || ''}
                onChange={(e) => setFormData({ ...formData, instructor: e.target.value })}
                placeholder="讲师名称"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">开始日期</label>
              <Input
                type="date"
                value={formData.start_date || ''}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">结束日期</label>
              <Input
                type="date"
                value={formData.end_date || ''}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">天数</label>
              <Input
                type="number"
                value={formData.days || ''}
                onChange={(e) => setFormData({ ...formData, days: parseInt(e.target.value) || undefined })}
                placeholder="天数"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">价格</label>
              <Input
                type="number"
                value={formData.price || ''}
                onChange={(e) => setFormData({ ...formData, price: parseInt(e.target.value) || undefined })}
                placeholder="价格"
                className="mt-1"
              />
            </div>
            <div className="col-span-2">
              <label className="text-sm font-medium">课程链接</label>
              <Input
                value={formData.course_url || ''}
                onChange={(e) => setFormData({ ...formData, course_url: e.target.value })}
                placeholder="https://..."
                className="mt-1"
              />
            </div>
            <div className="col-span-2">
              <label className="text-sm font-medium">课程说明</label>
              <textarea
                value={formData.course_description || ''}
                onChange={(e) => setFormData({ ...formData, course_description: e.target.value })}
                placeholder="课程简介..."
                className="mt-1 w-full p-2 border rounded-md min-h-[80px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSaveEdit} disabled={saving} className="bg-green-600 hover:bg-green-700">
              {saving ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : null}
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 新增弹窗 */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>新增课程</DialogTitle>
            <DialogDescription>添加新的培训课程</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="col-span-2">
              <label className="text-sm font-medium">课程名称 *</label>
              <Input
                value={newCourse.course_name || ''}
                onChange={(e) => setNewCourse({ ...newCourse, course_name: e.target.value })}
                placeholder="请输入课程名称"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">地区</label>
              <Input
                value={newCourse.region || ''}
                onChange={(e) => setNewCourse({ ...newCourse, region: e.target.value })}
                placeholder="如：上海"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">讲师</label>
              <Input
                value={newCourse.instructor || ''}
                onChange={(e) => setNewCourse({ ...newCourse, instructor: e.target.value })}
                placeholder="讲师名称"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">开始日期</label>
              <Input
                type="date"
                value={newCourse.start_date || ''}
                onChange={(e) => setNewCourse({ ...newCourse, start_date: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">结束日期</label>
              <Input
                type="date"
                value={newCourse.end_date || ''}
                onChange={(e) => setNewCourse({ ...newCourse, end_date: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">天数</label>
              <Input
                type="number"
                value={newCourse.days || ''}
                onChange={(e) => setNewCourse({ ...newCourse, days: parseInt(e.target.value) || undefined })}
                placeholder="天数"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">价格</label>
              <Input
                type="number"
                value={newCourse.price || ''}
                onChange={(e) => setNewCourse({ ...newCourse, price: parseInt(e.target.value) || undefined })}
                placeholder="价格"
                className="mt-1"
              />
            </div>
            <div className="col-span-2">
              <label className="text-sm font-medium">课程链接</label>
              <Input
                value={newCourse.course_url || ''}
                onChange={(e) => setNewCourse({ ...newCourse, course_url: e.target.value })}
                placeholder="https://..."
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleAdd} disabled={saving} className="bg-green-600 hover:bg-green-700">
              {saving ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : null}
              添加
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认 */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>确定要删除这门课程吗？此操作无法撤销。</DialogDescription>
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
