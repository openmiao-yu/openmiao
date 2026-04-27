'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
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
  Edit,
  Trash2,
  Download,
  Upload,
  Loader2,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle,
  X,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  FileDown,
  Square,
  CheckSquare,
  FileText,
  FileCheck,
  Link as LinkIcon,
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
  organizer?: string;
  attachment_url?: string;
  attachment_id?: number;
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
  const [instructor, setInstructor] = useState('');
  const [startDateFrom, setStartDateFrom] = useState('');
  const [startDateTo, setStartDateTo] = useState('');
  const [searching, setSearching] = useState(false);

  // 导出
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportMode, setExportMode] = useState<'selected' | 'all'>('all');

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

  // 导入弹窗
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ imported: number; skipped: number; errors: string[] } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 批量选择
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [batchDeleteDialogOpen, setBatchDeleteDialogOpen] = useState(false);
  const [batchDeleting, setBatchDeleting] = useState(false);
  const [batchLinkDialogOpen, setBatchLinkDialogOpen] = useState(false);
  const [batchLinkAction, setBatchLinkAction] = useState<'replace' | 'prefix' | 'suffix'>('replace');
  const [batchLinkValue, setBatchLinkValue] = useState('');
  const [batchLinkUrlParam, setBatchLinkUrlParam] = useState('');
  const [batchLinkLoading, setBatchLinkLoading] = useState(false);
  // 批量上传附件
  const [batchUploadDialogOpen, setBatchUploadDialogOpen] = useState(false);
  const [batchUploadFile, setBatchUploadFile] = useState<File | null>(null);
  const [batchUploadLoading, setBatchUploadLoading] = useState(false);
  const [batchUploadResult, setBatchUploadResult] = useState<{success: boolean; errors: string[]} | null>(null);
  const batchUploadInputRef = useRef<HTMLInputElement>(null);
  // 查看同课程多期
  const [viewCourseGroupDialogOpen, setViewCourseGroupDialogOpen] = useState(false);
  const [courseGroupName, setCourseGroupName] = useState('');
  const [courseGroupList, setCourseGroupList] = useState<Course[]>([]);
  const [courseGroupLoading, setCourseGroupLoading] = useState(false);

  // 全部删除
  const [deleteAllDialogOpen, setDeleteAllDialogOpen] = useState(false);
  const [deleteAllLoading, setDeleteAllLoading] = useState(false);

  // 下载模板
  const downloadTemplate = () => {
    const headers = ['课程名称', '地区', '开始日期', '结束日期', '天数', '价格', '讲师', '开课机构', '课程链接', '附件'];
    const exampleRows = [
      ['非人力资源经理的人力资源管理', '南京', '2026-04-23', '2026-04-24', '2', '3800', '王可新', '', '', ''],
      ['AI数字化转型实战训练营', '上海', '2026-05-15', '2026-05-16', '2', '4800', '讲师团', '', 'https://example.com/course1', ''],
      ['MTP管理才能发展训练', '北京', '2026-06-10', '2026-06-12', '3', '5800', '钱庆涛', '公开课', '', ''],
    ];
    const csv = [headers, ...exampleRows].map((r) => r.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `课程导入模板_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // 全选/取消全选
  const toggleSelectAll = () => {
    const courseList = courses || [];
    if (selectedIds.size === courseList.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(courseList.map((c) => c.id)));
    }
  };

  // 选择/取消单个
  const toggleSelect = (id: number) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  // 批量删除
  const handleBatchDelete = async () => {
    if (selectedIds.size === 0) return;
    
    setBatchDeleting(true);
    try {
      const deletePromises = Array.from(selectedIds).map((id) =>
        fetch(`/api/courses?id=${id}`, { method: 'DELETE' })
      );
      await Promise.all(deletePromises);
      setSelectedIds(new Set());
      setBatchDeleteDialogOpen(false);
      fetchCourses();
    } catch (error) {
      alert('批量删除失败');
    } finally {
      setBatchDeleting(false);
    }
  };

  // 批量修改课程链接
  const handleBatchUpdateLinks = async () => {
    if (selectedIds.size === 0) return;
    
    setBatchLinkLoading(true);
    try {
      const ids = Array.from(selectedIds);
      let newLink = '';
      
      if (batchLinkAction === 'replace') {
        newLink = batchLinkValue;
      } else if (batchLinkAction === 'prefix') {
        newLink = batchLinkUrlParam + batchLinkValue;
      } else if (batchLinkAction === 'suffix') {
        newLink = batchLinkValue + batchLinkUrlParam;
      }
      
      // 确保链接有协议
      if (newLink && !newLink.match(/^https?:\/\//)) {
        newLink = 'https://' + newLink;
      }
      
      const res = await fetch('/api/courses/batch-links', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, course_url: newLink }),
      });
      
      if (res.ok) {
        setSelectedIds(new Set());
        setBatchLinkDialogOpen(false);
        setBatchLinkValue('');
        setBatchLinkUrlParam('');
        fetchCourses();
      } else {
        alert('批量修改失败');
      }
    } catch (error) {
      alert('批量修改失败');
    } finally {
      setBatchLinkLoading(false);
    }
  };

  // 全部删除
  const handleDeleteAll = async () => {
    setDeleteAllLoading(true);
    try {
      // 获取所有课程并删除
      const res = await fetch('/api/courses?page=1&pageSize=10000');
      const data = await res.json();
      
      if (data.success && data.data && data.data.courses.length > 0) {
        const deletePromises = data.data.courses.map((course: Course) =>
          fetch(`/api/courses?id=${course.id}`, { method: 'DELETE' })
        );
        await Promise.all(deletePromises);
      }
      
      setDeleteAllDialogOpen(false);
      setSelectedIds(new Set());
      fetchCourses(true);
    } catch (error) {
      alert('全部删除失败');
    } finally {
      setDeleteAllLoading(false);
    }
  };

  // 查看同课程多期
  const handleViewCourseGroup = async (course: Course) => {
    setCourseGroupName(course.course_name);
    setCourseGroupLoading(true);
    setViewCourseGroupDialogOpen(true);
    try {
      // 根据课程名称查询所有期次
      const params = new URLSearchParams({ courseName: course.course_name });
      const res = await fetch(`/api/courses?${params}`);
      const data: CoursesResponse = await res.json();
      if (data.success && data.data) {
        setCourseGroupList(data.data.courses);
      }
    } catch (error) {
      console.error('获取课程组失败:', error);
    } finally {
      setCourseGroupLoading(false);
    }
  };

  // 批量上传附件到选中课程
  const handleBatchUploadAttachment = async () => {
    if (!batchUploadFile || selectedIds.size === 0) return;
    
    setBatchUploadLoading(true);
    setBatchUploadResult(null);
    try {
      const formData = new FormData();
      formData.append('file', batchUploadFile);
      formData.append('ids', JSON.stringify(Array.from(selectedIds)));
      
      const res = await fetch('/api/courses/batch-upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      setBatchUploadResult(data);
      
      if (data.success) {
        setSelectedIds(new Set());
        setBatchUploadDialogOpen(false);
        setBatchUploadFile(null);
        fetchCourses();
      }
    } catch (error) {
      setBatchUploadResult({ success: false, errors: ['上传失败'] });
    } finally {
      setBatchUploadLoading(false);
    }
  };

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
      if (instructor) params.append('instructor', instructor);
      if (startDateFrom) params.append('startDateFrom', startDateFrom);
      if (startDateTo) params.append('startDateTo', startDateTo);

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
    setInstructor('');
    setStartDateFrom('');
    setStartDateTo('');
    setSelectedIds(new Set());
    fetchCourses(true);
  };

  // 打开编辑
  const handleEdit = (course: Course) => {
    setEditingCourse(course);
    setFormData({ ...course });
    setEditDialogOpen(true);
  };

  // 保存编辑 - 自动处理链接协议前缀
  const handleSaveEdit = async () => {
    if (!editingCourse) return;
    setSaving(true);
    try {
      // 确保课程链接有协议前缀（仅当缺少协议时添加）
      let courseUrl = formData.course_url?.trim() || '';
      if (courseUrl && !courseUrl.startsWith('http://') && !courseUrl.startsWith('https://')) {
        courseUrl = 'https://' + courseUrl;
      }
      
      const res = await fetch('/api/courses', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editingCourse.id, ...formData, course_url: courseUrl }),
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

  // 新增 - 自动处理链接协议前缀
  const handleAdd = async () => {
    if (!newCourse.course_name) {
      alert('请填写课程名称');
      return;
    }
    setSaving(true);
    try {
      // 确保课程链接有协议前缀
      let courseUrl = newCourse.course_url?.trim() || '';
      if (courseUrl && !courseUrl.startsWith('http://') && !courseUrl.startsWith('https://')) {
        courseUrl = 'https://' + courseUrl;
      }
      
      const res = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newCourse, course_url: courseUrl, price_unit: '元' }),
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
  const handleExport = async () => {
    let exportCourses: Course[] = [];
    
    if (exportMode === 'selected') {
      // 导出已选择的课程
      exportCourses = courses.filter(c => selectedIds.has(c.id));
    } else {
      // 导出全部课程（需要获取所有数据）
      try {
        const params = new URLSearchParams({ pageSize: '10000' });
        if (region) params.append('region', region);
        if (courseName) params.append('courseName', courseName);
        if (instructor) params.append('instructor', instructor);
        if (startDateFrom) params.append('startDateFrom', startDateFrom);
        if (startDateTo) params.append('startDateTo', startDateTo);
        
        const res = await fetch(`/api/courses?${params}`);
        const data = await res.json();
        if (data.success && data.data) {
          exportCourses = data.data.courses;
        }
      } catch (error) {
        alert('导出失败');
        return;
      }
    }
    
    if (exportCourses.length === 0) {
      alert('没有可导出的课程');
      return;
    }
    
    const headers = ['课程名称', '地区', '开始日期', '结束日期', '天数', '价格', '价格单位', '讲师', '开课机构', '课程链接', '附件'];
    const rows = exportCourses.map((c) => [
      c.course_name,
      c.region || '',
      c.start_date || '',
      c.end_date || '',
      c.days || '',
      c.price || '',
      c.price_unit || '元',
      c.instructor || '',
      c.organizer || '',
      c.course_url || '',
      c.attachment_url || '',
    ]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `courses_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setExportDialogOpen(false);
  };

  // 处理文件选择
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      // 支持 Excel 和 Word/PDF 导入
      if (['xlsx', 'xls', 'csv', 'docx', 'doc', 'pdf'].includes(ext || '')) {
        setImportFile(file);
        setImportResult(null);
      } else {
        alert('请选择支持的文件格式 (.xlsx, .xls, .csv, .docx, .pdf)');
        e.target.value = '';
      }
    }
  };

  // 导入课程
  const handleImport = async () => {
    if (!importFile) {
      alert('请选择要导入的文件');
      return;
    }

    setImporting(true);
    setImportResult(null);

    try {
      // 读取文件内容
      const formData = new FormData();
      formData.append('files', importFile);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const result = await res.json();

      if (result.success) {
        // 提取导入的课程数量
        let totalImported = 0;
        let totalSkipped = 0;
        let allErrors: string[] = [];
        let importMessages: string[] = [];
        
        for (const item of result.data || []) {
          if (item.courses_imported) {
            totalImported += item.courses_imported;
          }
          if (item.import_skipped) {
            totalSkipped += item.import_skipped;
          }
          if (item.import_errors && item.import_errors.length > 0) {
            allErrors = allErrors.concat(item.import_errors);
          }
          if (item.import_message) {
            importMessages.push(item.import_message);
          }
        }
        
        // 如果没有任何导入也没有错误，提示用户检查文件格式
        if (totalImported === 0 && totalSkipped === 0 && allErrors.length === 0) {
          allErrors.push('未找到可导入的课程数据，请检查文件格式是否正确');
        }
        
        setImportResult({
          imported: totalImported,
          skipped: totalSkipped,
          errors: allErrors.length > 0 ? allErrors : importMessages,
        });
        
        // 刷新列表
        fetchCourses(true);
      } else {
        setImportResult({
          imported: 0,
          skipped: 0,
          errors: [result.error || '导入失败'],
        });
      }
    } catch (error) {
      setImportResult({
        imported: 0,
        skipped: 0,
        errors: ['导入过程出错，请重试'],
      });
    } finally {
      setImporting(false);
    }
  };

  // 关闭导入弹窗并重置
  const handleCloseImportDialog = () => {
    setImportDialogOpen(false);
    setImportFile(null);
    setImportResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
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
              {/* 课程名称 - 第一位 */}
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium whitespace-nowrap">课程名称:</label>
                <Input
                  placeholder="请输入课程名称"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  className="w-48"
                />
              </div>
              {/* 地区 - 第二位 */}
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium whitespace-nowrap">地区:</label>
                <Input
                  placeholder="请输入地区"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-40"
                />
              </div>
              {/* 讲师 - 第三位 */}
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium whitespace-nowrap">讲师:</label>
                <Input
                  placeholder="请输入讲师名称"
                  value={instructor}
                  onChange={(e) => setInstructor(e.target.value)}
                  className="w-40"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium whitespace-nowrap">开课时间:</label>
                <Input
                  type="date"
                  value={startDateFrom}
                  onChange={(e) => setStartDateFrom(e.target.value)}
                  className="w-36"
                  placeholder="开始日期"
                />
                <span className="text-gray-400">至</span>
                <Input
                  type="date"
                  value={startDateTo}
                  onChange={(e) => setStartDateTo(e.target.value)}
                  className="w-36"
                  placeholder="结束日期"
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
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          {/* 左侧：新增、每页数量、导入、导出 */}
          <div className="flex items-center gap-2 flex-wrap">
            <Button onClick={() => setAddDialogOpen(true)} className="bg-green-600 hover:bg-green-700">
              <Plus className="w-4 h-4 mr-1" />
              新增
            </Button>
            {/* 每页数量选择 - 放在导入按钮前 */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">每页:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="border rounded px-2 py-1 text-sm"
              >
                <option value={10}>10条/页</option>
                <option value={50}>50条/页</option>
              </select>
            </div>
            <Button variant="outline" onClick={() => setImportDialogOpen(true)}>
              <Upload className="w-4 h-4 mr-1" />
              导入
            </Button>
            <Button variant="outline" onClick={() => setExportDialogOpen(true)}>
              <Download className="w-4 h-4 mr-1" />
              导出
            </Button>
            {total > 0 && (
              <Button 
                variant="destructive" 
                onClick={() => setDeleteAllDialogOpen(true)}
              >
                <Trash2 className="w-4 h-4 mr-1" />
                删除全部 ({total})
              </Button>
            )}
          </div>
          {selectedIds.size > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">
                已选择 <span className="font-medium text-green-600">{selectedIds.size}</span> 项
              </span>
              <Button
                variant="default"
                size="sm"
                onClick={() => setBatchLinkDialogOpen(true)}
              >
                <ExternalLink className="w-4 h-4 mr-1" />
                修改课程链接
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => setBatchUploadDialogOpen(true)}
              >
                <Upload className="w-4 h-4 mr-1" />
                批量上传附件
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setBatchDeleteDialogOpen(true)}
              >
                <Trash2 className="w-4 h-4 mr-1" />
                批量删除
              </Button>
              <Button variant="outline" size="sm" onClick={() => setSelectedIds(new Set())}>
                取消选择
              </Button>
            </div>
          )}
        </div>

        {/* 数据表格 */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="w-12 text-center">
                      <input
                        type="checkbox"
                        checked={(selectedIds.size === (courses?.length || 0)) && (courses?.length || 0) > 0}
                        onChange={toggleSelectAll}
                        className="w-4 h-4 cursor-pointer"
                      />
                    </TableHead>
                    <TableHead className="w-12 text-center">序号</TableHead>
                    <TableHead>课程名称</TableHead>
                    <TableHead>地区</TableHead>
                    <TableHead>开始日期</TableHead>
                    <TableHead>结束日期</TableHead>
                    <TableHead className="text-center">天数</TableHead>
                    <TableHead className="text-right">价格</TableHead>
                    <TableHead>讲师</TableHead>
                    <TableHead>开课机构</TableHead>
                    <TableHead>课程链接</TableHead>
                    <TableHead>附件</TableHead>
                    <TableHead className="text-center">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={12} className="text-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto" />
                      </TableCell>
                    </TableRow>
                  ) : (courses?.length || 0) === 0 ? (
                    <TableRow>
                      <TableCell colSpan={12} className="text-center py-8 text-gray-500">
                        暂无课程数据
                      </TableCell>
                    </TableRow>
                  ) : (
                    courses.map((course, index) => (
                      <TableRow 
                        key={course.id} 
                        className={`hover:bg-gray-50 ${selectedIds.has(course.id) ? 'bg-green-50' : ''}`}
                      >
                        <TableCell className="text-center">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(course.id)}
                            onChange={() => toggleSelect(course.id)}
                            className="w-4 h-4 cursor-pointer"
                          />
                        </TableCell>
                        <TableCell className="text-center">{(page - 1) * pageSize + index + 1}</TableCell>
                        <TableCell className="font-medium">
                          <button
                            onClick={() => handleViewCourseGroup(course)}
                            className="text-left hover:text-blue-600 hover:underline"
                          >
                            <span className="text-orange-600">《</span>
                            {course.course_name}
                            <span className="text-orange-600">》</span>
                          </button>
                        </TableCell>
                        <TableCell>{course.region || '-'}</TableCell>
                        <TableCell>{course.start_date || '-'}</TableCell>
                        <TableCell>{course.end_date || '-'}</TableCell>
                        <TableCell className="text-center">{course.days || '-'}</TableCell>
                        <TableCell className="text-right text-red-600 font-medium">
                          {course.price ? `¥${course.price}` : '-'}
                        </TableCell>
                        <TableCell>{course.instructor || '-'}</TableCell>
                        <TableCell>{course.organizer || '-'}</TableCell>
                        <TableCell>
                          {course.course_url ? (
                            <a
                              href={course.course_url.startsWith('http') ? course.course_url : `https://${course.course_url}`}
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
                        <TableCell>
                          {course.attachment_url ? (
                            <a
                              href={course.attachment_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-green-600 hover:underline inline-flex items-center gap-1"
                            >
                              <FileText className="w-3 h-3" />
                              附件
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
                <SelectItem value="50">50条/页</SelectItem>
                <SelectItem value="100">100条/页</SelectItem>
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
              <label className="text-sm font-medium">开课机构</label>
              <Input
                value={formData.organizer || ''}
                onChange={(e) => setFormData({ ...formData, organizer: e.target.value })}
                placeholder="开课机构"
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
              <label className="text-sm font-medium">附件</label>
              <div className="mt-1">
                <input
                  type="file"
                  id="edit-attachment-upload"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      try {
                        const formDataUpload = new FormData();
                        formDataUpload.append('files', file);
                        formDataUpload.append('category', '课程附件');
                        formDataUpload.append('courseId', formData.id?.toString() || '');
                        formDataUpload.append('courseName', formData.course_name || '');
                        const res = await fetch('/api/attachment', {
                          method: 'POST',
                          body: formDataUpload,
                        });
                        const result = await res.json();
                        if (result.success && result.data?.[0]?.file_url) {
                          setFormData({ ...formData, attachment_url: result.data[0].file_url });
                          alert(result.message || '附件上传成功，已保存到知识库');
                        } else {
                          alert(result.error || '附件上传失败');
                        }
                      } catch (err) {
                        alert('附件上传失败');
                      }
                      e.target.value = '';
                    }
                  }}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
                />
                {formData.attachment_url && (
                  <div className="mt-2 text-sm text-green-600 flex items-center gap-2">
                    <FileCheck className="w-4 h-4" />
                    <span>已上传附件</span>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, attachment_url: '' })}
                      className="text-red-500 hover:underline ml-2"
                    >
                      移除
                    </button>
                  </div>
                )}
              </div>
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
              <label className="text-sm font-medium">开课机构</label>
              <Input
                value={newCourse.organizer || ''}
                onChange={(e) => setNewCourse({ ...newCourse, organizer: e.target.value })}
                placeholder="开课机构"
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
            <div className="col-span-2">
              <label className="text-sm font-medium">附件</label>
              <div className="mt-1">
                <input
                  type="file"
                  id="add-attachment-upload"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      try {
                        const formDataUpload = new FormData();
                        formDataUpload.append('files', file);
                        formDataUpload.append('category', '课程附件');
                        formDataUpload.append('courseId', '');
                        formDataUpload.append('courseName', newCourse.course_name || '');
                        const res = await fetch('/api/attachment', {
                          method: 'POST',
                          body: formDataUpload,
                        });
                        const result = await res.json();
                        if (result.success && result.data?.[0]?.file_url) {
                          setNewCourse({ ...newCourse, attachment_url: result.data[0].file_url });
                          alert(result.message || '附件上传成功，已保存到知识库');
                        } else {
                          alert(result.error || '附件上传失败');
                        }
                      } catch (err) {
                        alert('附件上传失败');
                      }
                      e.target.value = '';
                    }
                  }}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
                />
                {newCourse.attachment_url && (
                  <div className="mt-2 text-sm text-green-600 flex items-center gap-2">
                    <FileCheck className="w-4 h-4" />
                    <span>已上传附件</span>
                    <button
                      type="button"
                      onClick={() => setNewCourse({ ...newCourse, attachment_url: '' })}
                      className="text-red-500 hover:underline ml-2"
                    >
                      移除
                    </button>
                  </div>
                )}
              </div>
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

      {/* 导入弹窗 */}
      <Dialog open={importDialogOpen} onOpenChange={handleCloseImportDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>导入课程</DialogTitle>
            <DialogDescription>
              上传 Excel 批量导入，或上传 Word/PDF 自动解析课程内容。
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            {/* 文件选择 */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-green-500 transition-colors">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv,.docx,.doc,.pdf"
                onChange={handleFileChange}
                className="hidden"
                id="import-file-input"
              />
              <label htmlFor="import-file-input" className="cursor-pointer">
                <FileSpreadsheet className="w-12 h-12 mx-auto text-gray-400 mb-2" />
                {importFile ? (
                  <div className="text-green-600 font-medium">{importFile.name}</div>
                ) : (
                  <div className="text-gray-500">
                    <span className="text-green-600 hover:underline">点击选择文件</span>
                    <br />
                    <span className="text-sm">或将文件拖拽到此处</span>
                  </div>
                )}
              </label>
            </div>

            {/* 文件格式说明 */}
            <div className="bg-gray-50 rounded-lg p-4 text-sm">
              <div className="flex items-center justify-between mb-2">
                <div className="font-medium text-gray-700">支持的文件格式：</div>
                <Button variant="outline" size="sm" onClick={downloadTemplate}>
                  <FileDown className="w-4 h-4 mr-1" />
                  下载模板
                </Button>
              </div>
              <ul className="text-gray-600 space-y-1">
                <li>• Excel 文件 (.xlsx, .xls, .csv) - 批量导入课程</li>
                <li>• Word 文件 (.docx, .doc) - 从课程纲要文档导入</li>
                <li>• PDF 文件 (.pdf) - 从课程纲要文档导入</li>
              </ul>
              <div className="font-medium text-gray-700 mt-3 mb-2">Excel 文件应包含以下列：</div>
              <ul className="text-gray-600 space-y-1">
                <li>• 课程名称、地区、开始日期、结束日期、天数、价格、讲师、开课机构、课程链接、附件</li>
                <li>• <span className="text-orange-600">推荐使用下载的模板文件</span></li>
                <li>• 日期格式：YYYY-MM-DD，如 2026-06-11</li>
              </ul>
              <div className="font-medium text-gray-700 mt-3 mb-2">Word/PDF 文件应包含：</div>
              <ul className="text-gray-600 space-y-1">
                <li>• 课程名称、培训收益、培训对象、课程大纲、讲师介绍</li>
                <li>• 上传后会自动解析内容，可手动调整</li>
              </ul>
            </div>

            {/* 导入结果 */}
            {importResult && (
              <div className={`rounded-lg p-4 ${importResult.imported > 0 ? 'bg-green-50' : 'bg-red-50'}`}>
                {importResult.imported > 0 ? (
                  <div className="flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-medium text-green-800">
                        成功导入 {importResult.imported} 条课程数据
                      </div>
                      {importResult.skipped > 0 && (
                        <div className="text-sm text-green-700 mt-1">
                          跳过 {importResult.skipped} 条重复数据
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-medium text-red-800">导入失败</div>
                      <div className="text-sm text-red-700 mt-1">
                        {importResult.errors[0] || '请检查文件格式是否正确'}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseImportDialog}>
              {importResult && importResult.imported > 0 ? '完成' : '取消'}
            </Button>
            {(!importResult || importResult.imported === 0) && (
              <Button
                onClick={handleImport}
                disabled={!importFile || importing}
                className="bg-green-600 hover:bg-green-700"
              >
                {importing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                    导入中...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-1" />
                    开始导入
                  </>
                )}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 导出选择对话框 */}
      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>导出课程</DialogTitle>
            <DialogDescription>请选择导出方式</DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-3">
            <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="radio"
                name="exportMode"
                checked={exportMode === 'all'}
                onChange={() => setExportMode('all')}
                className="w-4 h-4"
              />
              <div>
                <div className="font-medium">导出全部课程</div>
                <div className="text-sm text-gray-500">共 {total} 条课程数据</div>
              </div>
            </label>
            <label className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 ${selectedIds.size === 0 ? 'opacity-50' : ''}`}>
              <input
                type="radio"
                name="exportMode"
                checked={exportMode === 'selected'}
                onChange={() => setExportMode('selected')}
                disabled={selectedIds.size === 0}
                className="w-4 h-4"
              />
              <div>
                <div className="font-medium">导出已选择课程</div>
                <div className="text-sm text-gray-500">已选择 {selectedIds.size} 条课程数据</div>
              </div>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExportDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleExport} className="bg-green-600 hover:bg-green-700">
              <Download className="w-4 h-4 mr-1" />
              确认导出
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 批量删除确认 */}
      <Dialog open={batchDeleteDialogOpen} onOpenChange={setBatchDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认批量删除</DialogTitle>
            <DialogDescription>
              确定要删除选中的 <span className="font-medium text-red-600">{selectedIds.size}</span> 门课程吗？此操作无法撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBatchDeleteDialogOpen(false)}>
              取消
            </Button>
            <Button variant="destructive" onClick={handleBatchDelete} disabled={batchDeleting}>
              {batchDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                  删除中...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-1" />
                  确认删除
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 批量修改课程链接 */}
      <Dialog open={batchLinkDialogOpen} onOpenChange={setBatchLinkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>批量修改课程链接</DialogTitle>
            <DialogDescription>
              将修改选中的 <span className="font-medium text-green-600">{selectedIds.size}</span> 门课程的链接
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium mb-2 block">修改方式</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="linkAction"
                    value="replace"
                    checked={batchLinkAction === 'replace'}
                    onChange={() => setBatchLinkAction('replace')}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">替换链接</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="linkAction"
                    value="prefix"
                    checked={batchLinkAction === 'prefix'}
                    onChange={() => setBatchLinkAction('prefix')}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">添加前缀</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="linkAction"
                    value="suffix"
                    checked={batchLinkAction === 'suffix'}
                    onChange={() => setBatchLinkAction('suffix')}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">添加后缀</span>
                </label>
              </div>
            </div>
            {batchLinkAction === 'replace' ? (
              <div>
                <label className="text-sm font-medium mb-2 block">新链接</label>
                <Input
                  placeholder="https://example.com/course"
                  value={batchLinkValue}
                  onChange={(e) => setBatchLinkValue(e.target.value)}
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    {batchLinkAction === 'prefix' ? '前缀' : '后缀'}
                  </label>
                  <Input
                    placeholder={batchLinkAction === 'prefix' ? 'https://' : '.html'}
                    value={batchLinkUrlParam}
                    onChange={(e) => setBatchLinkUrlParam(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">主体部分</label>
                  <Input
                    placeholder="example.com/course"
                    value={batchLinkValue}
                    onChange={(e) => setBatchLinkValue(e.target.value)}
                  />
                </div>
              </div>
            )}
            <p className="text-xs text-gray-500">
              示例：{batchLinkAction === 'replace' && '输入完整的新链接'}
              {batchLinkAction === 'prefix' && '"https://" + "example.com/course" → https://example.com/course'}
              {batchLinkAction === 'suffix' && '"example.com/course" + ".html" → example.com/course.html'}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBatchLinkDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleBatchUpdateLinks} disabled={batchLinkLoading || !batchLinkValue}>
              {batchLinkLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                  修改中...
                </>
              ) : (
                <>
                  <ExternalLink className="w-4 h-4 mr-1" />
                  确认修改
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 批量上传附件 */}
      <Dialog open={batchUploadDialogOpen} onOpenChange={setBatchUploadDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>批量上传附件</DialogTitle>
            <DialogDescription>
              为选中的 <span className="font-medium text-green-600">{selectedIds.size}</span> 门课程上传附件（PDF/Word/图片）
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                batchUploadFile ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:border-green-400 hover:bg-gray-50'
              }`}
              onClick={() => document.getElementById('batch-file-input')?.click()}
            >
              <input
                type="file"
                id="batch-file-input"
                className="hidden"
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setBatchUploadFile(file);
                  }
                }}
              />
              {batchUploadFile ? (
                <div className="flex items-center justify-center gap-2">
                  <FileText className="w-8 h-8 text-green-600" />
                  <div className="text-left">
                    <p className="font-medium text-green-700">{batchUploadFile.name}</p>
                    <p className="text-xs text-gray-500">{(batchUploadFile.size / 1024).toFixed(1)} KB</p>
                  </div>
                  <button
                    className="ml-2 p-1 hover:bg-red-100 rounded"
                    onClick={(e) => {
                      e.stopPropagation();
                      setBatchUploadFile(null);
                    }}
                  >
                    <X className="w-4 h-4 text-red-500" />
                  </button>
                </div>
              ) : (
                <>
                  <Upload className="w-10 h-10 mx-auto text-gray-400 mb-2" />
                  <p className="text-sm text-gray-600">点击选择文件或将文件拖拽到此处</p>
                  <p className="text-xs text-gray-400 mt-1">支持 PDF、Word、图片格式</p>
                </>
              )}
            </div>
            <p className="text-xs text-gray-500">
              上传后，所有选中课程将关联同一个附件文档
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setBatchUploadDialogOpen(false);
              setBatchUploadFile(null);
            }}>
              取消
            </Button>
            <Button onClick={handleBatchUploadAttachment} disabled={batchUploadLoading || !batchUploadFile}>
              {batchUploadLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                  上传中...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-1" />
                  上传并关联
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 查看同课程多期 */}
      <Dialog open={viewCourseGroupDialogOpen} onOpenChange={setViewCourseGroupDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>查看「{courseGroupName}」的所有期次</DialogTitle>
            <DialogDescription>
              共找到 <span className="font-medium text-blue-600">{courseGroupList.length}</span> 期课程
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto">
            {courseGroupLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              </div>
            ) : (
              <div className="space-y-2">
                {courseGroupList.map((course, index) => (
                  <div
                    key={course.id}
                    className="flex items-center justify-between p-3 border rounded-lg bg-gray-50 hover:bg-gray-100"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">第{index + 1}期</span>
                        <span className="text-sm font-medium">{course.region}</span>
                        <span className="text-xs text-gray-500">
                          {course.start_date} ~ {course.end_date}
                        </span>
                        <span className="text-xs text-gray-500">{course.days}天</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {course.attachment_id ? (
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded flex items-center gap-1">
                          <FileText className="w-3 h-3" />
                          已关联
                        </span>
                      ) : (
                        <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded">未关联</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewCourseGroupDialogOpen(false)}>
              关闭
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

      {/* 全部删除确认 */}
      <Dialog open={deleteAllDialogOpen} onOpenChange={setDeleteAllDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600">确认全部删除</DialogTitle>
            <DialogDescription>
              确定要删除全部 <span className="font-medium text-red-600">{total}</span> 门课程吗？
              <br />
              <span className="text-orange-500">此操作无法撤销，请谨慎操作！</span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteAllDialogOpen(false)}>
              取消
            </Button>
            <Button variant="destructive" onClick={handleDeleteAll} disabled={deleteAllLoading}>
              {deleteAllLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                  删除中...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-1" />
                  确认全部删除
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
