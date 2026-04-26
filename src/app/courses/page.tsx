'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Search, Calendar, MapPin, BookOpen, Filter, ChevronLeft, ChevronRight } from 'lucide-react';

interface Course {
  id: number;
  course_name: string;
  course_code: string;
  category: string;
  city: string;
  start_date: string;
  end_date: string;
  price: number;
  price_unit: string;
  thumbnail_url: string;
  course_intro: string;
  slug?: string;
  is_featured: boolean;
  is_published: boolean;
  view_count: number;
}

const CATEGORIES = [
  '采购管理培训',
  '人力资源培训',
  '财务管理培训',
  '市场营销培训',
  '生产管理培训',
  '质量管理培训',
  '项目管理培训',
  '领导力培训',
];

const CITIES = [
  '北京', '上海', '广州', '深圳', '杭州', '成都', '南京', '武汉',
  '西安', '重庆', '苏州', '天津', '青岛', '厦门', '长沙', '郑州',
];

// 内部组件 - 使用 useSearchParams
function CourseListContent() {
  const searchParams = useSearchParams();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const pageSize = 12;

  useEffect(() => {
    loadCourses();
  }, [page, category, city, keyword]);

  const loadCourses = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: pageSize.toString(),
        published: 'true',
      });
      
      if (keyword) params.set('keyword', keyword);
      if (category) params.set('category', category);
      if (city) params.set('city', city);

      const res = await fetch(`/api/courses?${params}`);
      const data = await res.json();
      
      if (data.success) {
        setCourses(data.data || []);
        setTotalPages(data.pagination?.totalPages || 1);
      }
    } catch (err) {
      console.error('Failed to load courses:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadCourses();
  };

  const clearFilters = () => {
    setKeyword('');
    setCategory('');
    setCity('');
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center text-gray-600 hover:text-gray-900">
              返回首页
            </Link>
            <h1 className="text-xl font-bold text-gray-900">公开课课程</h1>
            <div className="w-20" />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* 搜索和筛选 */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
          <form onSubmit={handleSearch} className="space-y-4">
            {/* 搜索框 */}
            <div className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  placeholder="搜索课程名称、编号..."
                  value={keyword}
                  onChange={e => setKeyword(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button type="submit">搜索</Button>
            </div>

            {/* 筛选条件 */}
            <div className="flex flex-wrap gap-4 items-center">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-600">筛选：</span>
              </div>
              
              <Select value={category} onValueChange={v => { setCategory(v); setPage(1); }}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="选择类别" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">全部分类</SelectItem>
                  {CATEGORIES.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={city} onValueChange={v => { setCity(v); setPage(1); }}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="选择城市" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">全部城市</SelectItem>
                  {CITIES.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {(category || city || keyword) && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  清除筛选
                </Button>
              )}
            </div>
          </form>

          {/* 热门标签 */}
          <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t">
            <span className="text-sm text-gray-500 mr-2">热门类别：</span>
            {CATEGORIES.slice(0, 6).map(cat => (
              <Badge 
                key={cat} 
                variant={category === cat ? 'default' : 'secondary'}
                className="cursor-pointer"
                onClick={() => setCategory(category === cat ? '' : cat)}
              >
                {cat}
              </Badge>
            ))}
          </div>
        </div>

        {/* 课程列表 */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
          </div>
        ) : courses.length === 0 ? (
          <div className="text-center py-20">
            <BookOpen className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-600 mb-2">暂无相关课程</h3>
            <p className="text-gray-500 mb-4">试试调整筛选条件</p>
            <Button variant="outline" onClick={clearFilters}>清除筛选</Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {courses.map(course => (
                <Link key={course.id} href={`/courses/${course.slug || course.id}`}>
                  <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer group">
                    {/* 课程图片 */}
                    <div className="aspect-[16/9] bg-gradient-to-br from-orange-400 to-red-500 relative overflow-hidden">
                      {course.thumbnail_url ? (
                        <img 
                          src={course.thumbnail_url} 
                          alt={course.course_name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white text-4xl font-bold opacity-50">
                          {course.course_name?.charAt(0) || '课'}
                        </div>
                      )}
                      {course.is_featured && (
                        <Badge className="absolute top-2 left-2 bg-yellow-500">
                          精选
                        </Badge>
                      )}
                      <div className="absolute top-2 right-2 bg-white/90 px-2 py-1 rounded text-xs font-medium text-gray-700">
                        {course.view_count || 0} 人浏览
                      </div>
                    </div>

                    <CardContent className="p-4">
                      {/* 类别标签 */}
                      {course.category && (
                        <Badge variant="secondary" className="mb-2 text-xs">
                          {course.category}
                        </Badge>
                      )}

                      {/* 课程名称 */}
                      <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2 group-hover:text-orange-600 transition-colors">
                        {course.course_name}
                      </h3>

                      {/* 课程编号 */}
                      <p className="text-xs text-gray-400 mb-3">
                        {course.course_code}
                      </p>

                      {/* 时间地点 */}
                      <div className="space-y-1 text-sm text-gray-600 mb-3">
                        {course.start_date && (
                          <div className="flex items-center">
                            <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                            <span className="truncate">
                              {course.start_date}
                              {course.end_date && ` ~ ${course.end_date}`}
                            </span>
                          </div>
                        )}
                        {course.city && (
                          <div className="flex items-center">
                            <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                            <span>{course.city}</span>
                          </div>
                        )}
                      </div>

                      {/* 价格 */}
                      <div className="flex items-center justify-between pt-3 border-t">
                        <div>
                          <span className="text-xl font-bold text-orange-600">
                            ¥{course.price || 0}
                          </span>
                          <span className="text-sm text-gray-500 ml-1">
                            {course.price_unit}
                          </span>
                        </div>
                        <Button size="sm" variant="outline" className="text-orange-600 border-orange-600 hover:bg-orange-50">
                          查看详情
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>

            {/* 分页 */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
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
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

// 包装组件 - 添加 Suspense boundary
export default function CourseListPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    }>
      <CourseListContent />
    </Suspense>
  );
}
