'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Loader2, Search, BookOpen, MapPin, User, Calendar, ExternalLink, Filter, X } from 'lucide-react';

interface Course {
  id: number;
  course_name: string;
  course_code: string;
  region?: string;
  city?: string;
  start_date?: string;
  end_date?: string;
  days?: number;
  price?: number;
  price_unit?: string;
  instructor?: string;
  course_url?: string;
  original_filename?: string;
  created_at: string;
}

export default function TrainingCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  
  // 搜索条件
  const [region, setRegion] = useState('');
  const [courseName, setCourseName] = useState('');
  const [instructor, setInstructor] = useState('');
  const [startDateFrom, setStartDateFrom] = useState('');
  const [startDateTo, setStartDateTo] = useState('');
  
  // 分页
  const [page, setPage] = useState(1);
  const pageSize = 20;

  // 加载课程
  const loadCourses = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: pageSize.toString(),
      });
      
      if (region) params.append('region', region);
      if (courseName) params.append('courseName', courseName);
      if (instructor) params.append('instructor', instructor);
      if (startDateFrom) params.append('startDateFrom', startDateFrom);
      if (startDateTo) params.append('startDateTo', startDateTo);

      const res = await fetch(`/api/courses?${params}`);
      const data = await res.json();
      
      if (data.success) {
        setCourses(data.data || []);
        setTotal(data.pagination?.total || 0);
      }
    } catch (err) {
      console.error('Failed to load courses:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, [page, region, startDateFrom, startDateTo]);

  // 监听讲师和课程名称的搜索按钮
  const handleSearch = () => {
    setPage(1);
    loadCourses();
  };

  // 清除筛选
  const clearFilters = () => {
    setRegion('');
    setCourseName('');
    setInstructor('');
    setStartDateFrom('');
    setStartDateTo('');
    setPage(1);
  };

  const hasFilters = region || courseName || instructor || startDateFrom || startDateTo;

  // 跳转到课程链接
  const handleCourseClick = (course: Course) => {
    if (course.course_url) {
      window.open(course.course_url, '_blank');
    }
  };

  // 计算总页数
  const totalPages = Math.ceil(total / pageSize);

  // 获取年份选项
  const currentYear = new Date().getFullYear();
  const years = [currentYear, currentYear + 1];

  // 获取月份
  const months = [
    { value: '01', label: '1月' },
    { value: '02', label: '2月' },
    { value: '03', label: '3月' },
    { value: '04', label: '4月' },
    { value: '05', label: '5月' },
    { value: '06', label: '6月' },
    { value: '07', label: '7月' },
    { value: '08', label: '8月' },
    { value: '09', label: '9月' },
    { value: '10', label: '10月' },
    { value: '11', label: '11月' },
    { value: '12', label: '12月' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <header className="bg-green-700 text-white">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 hover:text-green-100">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
              首页
            </Link>
            <span className="flex items-center gap-2 bg-green-800 px-4 py-2 rounded-md font-medium">
              <BookOpen className="w-4 h-4" />
              企业培训课程
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* 页面标题 */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">企业培训课程</h1>
          <p className="text-gray-600 mt-1">共找到 {total} 个课程</p>
        </div>

        {/* 搜索区域 */}
        <Card className="mb-6">
          <CardContent className="p-4">
            {/* 第一行：地区、课程名称、讲师 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {/* 地区 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">地区</label>
                <Input
                  placeholder="请输入地区"
                  value={region}
                  onChange={e => setRegion(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()}
                />
              </div>

              {/* 课程名称 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">课程名称</label>
                <Input
                  placeholder="请输入课程名称"
                  value={courseName}
                  onChange={e => setCourseName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()}
                />
              </div>

              {/* 讲师 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">讲师</label>
                <Input
                  placeholder="请输入讲师姓名"
                  value={instructor}
                  onChange={e => setInstructor(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()}
                />
              </div>
            </div>

            {/* 第二行：开课日期范围 */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">开课日期（从）</label>
                <Input
                  type="date"
                  value={startDateFrom}
                  onChange={e => setStartDateFrom(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">开课日期（至）</label>
                <Input
                  type="date"
                  value={startDateTo}
                  onChange={e => setStartDateTo(e.target.value)}
                />
              </div>
            </div>

            {/* 操作按钮 */}
            <div className="flex items-center gap-2">
              <Button onClick={handleSearch} className="bg-green-600 hover:bg-green-700">
                <Search className="w-4 h-4 mr-2" />
                查询
              </Button>
              {hasFilters && (
                <Button variant="outline" onClick={clearFilters}>
                  <X className="w-4 h-4 mr-2" />
                  清除筛选
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 课程列表 */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-green-600" />
          </div>
        ) : courses.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <BookOpen className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-600 mb-2">暂无相关课程</h3>
              <p className="text-gray-500 mb-4">试试调整筛选条件</p>
              {hasFilters && (
                <Button variant="outline" onClick={clearFilters}>清除筛选</Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <>
            {/* 课程表格 */}
            <Card>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">课程名称</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">地区</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">开课日期</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">天数</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">讲师</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">价格</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {courses.map((course) => (
                      <tr key={course.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">{course.course_name}</div>
                          {course.course_code && (
                            <div className="text-xs text-gray-400 mt-1">编号：{course.course_code}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          <div className="flex items-center">
                            <MapPin className="w-4 h-4 mr-1 text-gray-400" />
                            {course.region || course.city || '-'}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          <div className="flex items-center">
                            <Calendar className="w-4 h-4 mr-1 text-gray-400" />
                            {course.start_date ? (
                              <>
                                {course.start_date}
                                {course.end_date && ` ~ ${course.end_date}`}
                              </>
                            ) : '-'}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {course.days ? `${course.days}天` : '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          <div className="flex items-center">
                            <User className="w-4 h-4 mr-1 text-gray-400" />
                            {course.instructor || '-'}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {course.price ? (
                            <span className="text-orange-600 font-medium">
                              ¥{course.price}{course.price_unit || ''}
                            </span>
                          ) : '-'}
                        </td>
                        <td className="px-4 py-3">
                          <Button 
                            size="sm" 
                            variant="outline"
                            className={course.course_url ? 'text-green-600 border-green-600 hover:bg-green-50' : 'text-gray-400'}
                            onClick={() => handleCourseClick(course)}
                            disabled={!course.course_url}
                            title={course.course_url ? '查看详情' : '暂无详情链接'}
                          >
                            <ExternalLink className="w-4 h-4 mr-1" />
                            查看详情
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* 分页 */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  上一页
                </Button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (page <= 3) {
                      pageNum = i + 1;
                    } else if (page >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = page - 2 + i;
                    }
                    return (
                      <Button
                        key={pageNum}
                        variant={page === pageNum ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setPage(pageNum)}
                        className="w-10"
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  下一页
                </Button>

                <span className="text-sm text-gray-500 ml-4">
                  共 {totalPages} 页
                </span>
              </div>
            )}
          </>
        )}
      </main>

      {/* 底部 */}
      <footer className="bg-gray-800 text-white py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm text-gray-400">
          <p>Copyright © 2024 喵仟仟 All Rights Reserved</p>
        </div>
      </footer>
    </div>
  );
}
