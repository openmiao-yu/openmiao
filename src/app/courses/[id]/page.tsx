'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Loader2, ArrowLeft, Calendar, MapPin, User, BookOpen, Award, Phone, Mail, Download, Share2, Clock } from 'lucide-react';

interface Course {
  id: number;
  course_name: string;
  course_code: string;
  course_intro: string;
  course_description: string;
  category: string;
  city: string;
  start_date: string;
  end_date: string;
  days: number;
  price: number;
  price_unit: string;
  instructor: string;
  instructor_title: string;
  instructor_intro: string;
  target_audience: string;
  benefits: string;
  outline: string;
  keywords: string;
  thumbnail_url: string;
  contact_phone: string;
  contact_email: string;
  schedule_info: string;
  view_count: number;
  is_featured: boolean;
}

export default function CourseDetailPage() {
  const params = useParams();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    loadCourse();
  }, [params.id]);

  const loadCourse = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/courses/${params.id}`);
      const data = await res.json();
      
      if (data.success) {
        setCourse(data.data);
      } else {
        setError(data.error || '课程不存在');
      }
    } catch (err) {
      setError('加载失败');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async () => {
    if (!course) return;
    setApplying(true);
    
    // 模拟报名
    setTimeout(() => {
      alert(`课程 "${course.course_name}" 报名成功！\n\n我们的工作人员将在24小时内与您联系。\n\n联系电话：${course.contact_phone || '400-8228-121'}`);
      setApplying(false);
    }, 1000);
  };

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: course?.course_name,
        text: `${course?.course_name} - ${course?.city}`,
        url,
      });
    } else {
      navigator.clipboard.writeText(url);
      alert('链接已复制到剪贴板');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">课程不存在</h1>
        <p className="text-gray-500 mb-6">{error}</p>
        <Link href="/courses">
          <Button>返回课程列表</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/courses" className="flex items-center text-gray-600 hover:text-gray-900">
              <ArrowLeft className="w-5 h-5 mr-2" />
              返回课程列表
            </Link>
            <div className="flex items-center gap-4">
              <Badge variant="outline" className="text-gray-500">
                浏览 {course.view_count || 0} 次
              </Badge>
              <Button variant="outline" size="sm" onClick={handleShare}>
                <Share2 className="w-4 h-4 mr-2" />
                分享
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 左侧主内容 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 课程标题 */}
            <Card>
              <CardContent className="p-6">
                {course.is_featured && (
                  <Badge className="mb-3 bg-yellow-500">精选课程</Badge>
                )}
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                  {course.course_name}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                  <span className="bg-gray-100 px-3 py-1 rounded">
                    课程编号：{course.course_code}
                  </span>
                  {course.category && (
                    <Link href={`/courses?category=${encodeURIComponent(course.category)}`} className="text-orange-600 hover:underline">
                      {course.category}
                    </Link>
                  )}
                </div>
                
                {course.keywords && (
                  <div className="mt-4">
                    <p className="text-sm text-gray-500 mb-2">关键词：</p>
                    <div className="flex flex-wrap gap-2">
                      {course.keywords.split(/[,，]/).filter(Boolean).map((kw, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {kw.trim()}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 课程简介 */}
            {course.course_intro && (
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-semibold mb-3 flex items-center">
                    <BookOpen className="w-5 h-5 mr-2 text-orange-500" />
                    课程简介
                  </h2>
                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {course.course_intro}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* 培训收益 */}
            {course.benefits && (
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-semibold mb-4 flex items-center">
                    <Award className="w-5 h-5 mr-2 text-orange-500" />
                    培训收益
                  </h2>
                  <ul className="space-y-2">
                    {course.benefits.split('\n').filter(line => line.trim()).map((benefit, i) => {
                      // 清理格式
                      const cleanBenefit = benefit.replace(/^[#*【】\[\]0-9.、\s]+/g, '').trim();
                      if (!cleanBenefit) return null;
                      return (
                        <li key={i} className="flex items-start">
                          <span className="w-2 h-2 bg-orange-500 rounded-full mt-2 mr-3 flex-shrink-0" />
                          <span className="text-gray-700">{cleanBenefit}</span>
                        </li>
                      );
                    })}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* 培训对象 */}
            {course.target_audience && (
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-semibold mb-3 flex items-center">
                    <User className="w-5 h-5 mr-2 text-orange-500" />
                    培训对象
                  </h2>
                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {course.target_audience}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* 课程大纲 */}
            {course.outline && (
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-semibold mb-4 flex items-center">
                    <BookOpen className="w-5 h-5 mr-2 text-orange-500" />
                    课程大纲
                  </h2>
                  <div className="space-y-4 text-gray-700">
                    {course.outline.split('\n').map((line, i) => {
                      // 模块标题
                      if (line.match(/^模块[一二三四五六七八九十\d]+[：:.]?\s*/)) {
                        return (
                          <div key={i} className="font-semibold text-gray-900 mt-4 mb-2 flex items-center">
                            <span className="w-8 h-8 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-sm mr-3">
                              {i + 1}
                            </span>
                            {line.replace(/^模块[一二三四五六七八九十\d]+[：:.]?\s*/, '')}
                          </div>
                        );
                      }
                      // 子内容
                      const cleanLine = line.replace(/^[\s]+/, '').trim();
                      if (!cleanLine || cleanLine.match(/^【.*】$/)) return null;
                      if (cleanLine.match(/^[一二三四五六七八九十]、/) || cleanLine.match(/^\d+[.、]/)) {
                        return (
                          <div key={i} className="ml-4 py-1 flex items-start">
                            <span className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-2 mr-3 flex-shrink-0" />
                            <span className="leading-relaxed whitespace-pre-wrap">{cleanLine.replace(/^[a-z][\)\.、\s]+/i, '')}</span>
                          </div>
                        );
                      }
                      return (
                        <p key={i} className="ml-4 py-1 text-gray-600 whitespace-pre-wrap">
                          {cleanLine}
                        </p>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 讲师介绍 */}
            {(course.instructor || course.instructor_intro) && (
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-semibold mb-4 flex items-center">
                    <User className="w-5 h-5 mr-2 text-orange-500" />
                    讲师介绍
                  </h2>
                  <div className="flex gap-4">
                    <div className="w-20 h-20 bg-gradient-to-br from-orange-400 to-red-500 rounded-full flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
                      {course.instructor?.charAt(0) || '讲'}
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">
                        {course.instructor || '讲师'}
                      </h3>
                      {course.instructor_title && (
                        <p className="text-orange-600 text-sm mb-2">{course.instructor_title}</p>
                      )}
                      {course.instructor_intro && (
                        <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
                          {course.instructor_intro}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* 右侧侧边栏 */}
          <div className="space-y-6">
            {/* 报名卡片 */}
            <Card className="sticky top-4">
              <CardContent className="p-6">
                {/* 价格 */}
                <div className="mb-4">
                  <span className="text-3xl font-bold text-orange-600">
                    ¥{course.price || 0}
                  </span>
                  <span className="text-gray-500 ml-1">{course.price_unit}</span>
                </div>

                {/* 时间地点 */}
                <div className="space-y-3 mb-6">
                  {course.start_date && (
                    <div className="flex items-center text-gray-600">
                      <Calendar className="w-5 h-5 mr-3 text-gray-400" />
                      <span>
                        {course.start_date}
                        {course.end_date && ` 至 ${course.end_date}`}
                        {course.days && ` (${course.days}天)`}
                      </span>
                    </div>
                  )}
                  {course.city && (
                    <div className="flex items-center text-gray-600">
                      <MapPin className="w-5 h-5 mr-3 text-gray-400" />
                      <span>{course.city}</span>
                    </div>
                  )}
                  {course.schedule_info && (
                    <div className="flex items-center text-gray-600">
                      <Clock className="w-5 h-5 mr-3 text-gray-400" />
                      <span className="text-sm">{course.schedule_info}</span>
                    </div>
                  )}
                </div>

                <Separator className="my-4" />

                {/* 报名按钮 */}
                <Button 
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white"
                  size="lg"
                  onClick={handleApply}
                  disabled={applying}
                >
                  {applying ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      处理中...
                    </>
                  ) : (
                    '立即报名'
                  )}
                </Button>

                {/* 课程说明 */}
                {course.course_intro && (
                  <p className="mt-4 text-sm text-gray-500">
                    {course.course_intro}
                  </p>
                )}

                <Separator className="my-4" />

                {/* 联系方式 */}
                <div className="space-y-3 text-sm">
                  <div className="flex items-center">
                    <Phone className="w-4 h-4 mr-2 text-gray-400" />
                    <span className="text-gray-600">
                      {course.contact_phone || '400-8228-121'}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <Mail className="w-4 h-4 mr-2 text-gray-400" />
                    <span className="text-gray-600">
                      {course.contact_email || 'Service@mingketang.com'}
                    </span>
                  </div>
                </div>

                {/* 下载课程纲要 */}
                {course.course_code && (
                  <Button variant="outline" className="w-full mt-4">
                    <Download className="w-4 h-4 mr-2" />
                    下载课程纲要
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* 其它城市 */}
            <Card>
              <CardContent className="p-4">
                <h3 className="font-medium text-gray-800 mb-3">其它城市安排</h3>
                <div className="flex flex-wrap gap-2">
                  {['上海', '北京', '广州', '杭州', '成都'].filter(c => c !== course.city).map(city => (
                    <Link key={city} href={`/courses?city=${encodeURIComponent(city)}`}>
                      <Badge variant="secondary" className="cursor-pointer hover:bg-gray-200">
                        {city}
                      </Badge>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* 底部联系栏 */}
      <div className="fixed bottom-0 left-0 right-0 bg-gray-800 text-white py-3">
        <div className="container mx-auto px-4 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <span className="text-sm">咨询电话：{course.contact_phone || '400-8228-121'}</span>
            <span className="text-sm hidden sm:inline">
              邮箱：{course.contact_email || 'Service@mingketang.com'}
            </span>
          </div>
          <Button 
            className="bg-orange-500 hover:bg-orange-600"
            onClick={handleApply}
          >
            我要报名
          </Button>
        </div>
      </div>

      {/* 底部占位 */}
      <div className="h-16" />
    </div>
  );
}
