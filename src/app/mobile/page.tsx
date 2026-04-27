"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  MessageCircle,
  BookOpen,
  Search,
  Calendar,
  Users,
  ChevronRight,
  Sparkles,
  Clock,
  MapPin,
  Star,
} from "lucide-react";

// 热门课程数据
const popularCourses = [
  {
    id: 1,
    name: "研发项目管理实战",
    instructor: "张明",
    date: "2026-06-15",
    location: "上海",
    days: 2,
    price: 3800,
  },
  {
    id: 2,
    name: "高效沟通技巧",
    instructor: "李华",
    date: "2026-06-20",
    location: "北京",
    days: 1,
    price: 2800,
  },
  {
    id: 3,
    name: "领导力提升训练",
    instructor: "王强",
    date: "2026-07-01",
    location: "深圳",
    days: 3,
    price: 5800,
  },
];

// 快捷功能
const quickActions = [
  { icon: BookOpen, label: "课程列表", href: "/courses", color: "bg-blue-500" },
  { icon: MessageCircle, label: "智能问答", href: "/chat", color: "bg-green-500" },
  { icon: Calendar, label: "培训日历", href: "/calendar", color: "bg-orange-500" },
  { icon: Users, label: "讲师团队", href: "/instructors", color: "bg-purple-500" },
];

export default function MobileHome() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* 顶部搜索栏 */}
      <header className="bg-white px-4 py-4 sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              type="text"
              placeholder="搜索课程、讲师..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12 rounded-full bg-gray-100 border-0 focus:bg-white"
            />
          </div>
          <Button variant="ghost" size="icon" className="shrink-0">
            <MessageCircle className="w-6 h-6 text-gray-600" />
          </Button>
        </div>
      </header>

      {/* 欢迎区域 */}
      <section className="px-4 py-6 bg-gradient-to-br from-blue-500 to-blue-600 text-white">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-1">培训智能助手</h1>
            <p className="text-blue-100 text-sm mb-4">随时随地获取培训知识</p>
          </div>
          <div className="bg-white/20 rounded-full p-2">
            <Sparkles className="w-6 h-6" />
          </div>
        </div>
        
        {/* 快捷入口卡片 */}
        <div className="bg-white/10 backdrop-blur rounded-2xl p-4 mt-4">
          <p className="text-sm text-blue-100 mb-3">快捷功能</p>
          <div className="grid grid-cols-4 gap-2">
            {quickActions.map((action) => (
              <Link key={action.label} href={action.href}>
                <div className="flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-white/10 transition">
                  <div className={`${action.color} w-10 h-10 rounded-full flex items-center justify-center`}>
                    <action.icon className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-xs">{action.label}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 热门课程 */}
      <section className="px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">热门课程</h2>
          <Link href="/courses" className="text-sm text-blue-500 flex items-center gap-1">
            查看全部 <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
        
        <div className="space-y-3">
          {popularCourses.map((course) => (
            <Link key={course.id} href={`/courses/${course.id}`}>
              <Card className="p-4 hover:shadow-md transition-shadow">
                <div className="flex gap-3">
                  <div className="bg-blue-100 text-blue-600 rounded-lg w-12 h-12 flex items-center justify-center shrink-0">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 mb-1 truncate">
                      {course.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {course.instructor}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {course.location}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        <Clock className="w-3 h-3" />
                        {course.date}
                      </span>
                      <Badge variant="secondary" className="text-xs">
                        {course.days}天
                      </Badge>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-lg font-bold text-blue-600">
                      ¥{course.price}
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* AI 问答入口 */}
      <section className="px-4 py-6">
        <Link href="/chat">
          <Card className="p-5 bg-gradient-to-r from-green-50 to-blue-50 border-green-200 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4">
              <div className="bg-green-500 w-14 h-14 rounded-2xl flex items-center justify-center shrink-0">
                <MessageCircle className="w-7 h-7 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-1">智能问答助手</h3>
                <p className="text-sm text-gray-500">基于知识库的 AI 培训咨询</p>
              </div>
              <ChevronRight className="w-6 h-6 text-gray-400" />
            </div>
          </Card>
        </Link>
      </section>

      {/* 推荐标签 */}
      <section className="px-4 py-4">
        <h2 className="text-lg font-semibold mb-4">推荐分类</h2>
        <div className="flex flex-wrap gap-2">
          {["管理技能", "技术培训", "销售技巧", "人力资源", "财务管理", "领导力"].map(
            (tag) => (
              <Link key={tag} href={`/courses?category=${tag}`}>
                <Badge
                  variant="secondary"
                  className="px-4 py-2 text-sm hover:bg-blue-100 hover:text-blue-700 transition-colors"
                >
                  {tag}
                </Badge>
              </Link>
            )
          )}
        </div>
      </section>

      {/* 底部导航 */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2 z-50">
        <div className="flex justify-around">
          {[
            { icon: BookOpen, label: "课程", href: "/courses", active: false },
            { icon: MessageCircle, label: "问答", href: "/chat", active: true },
            { icon: Calendar, label: "日历", href: "/calendar", active: false },
            { icon: Users, label: "我的", href: "/profile", active: false },
          ].map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`flex flex-col items-center gap-1 py-2 px-4 rounded-xl transition-colors ${
                item.active
                  ? "text-blue-600 bg-blue-50"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <item.icon className="w-6 h-6" />
              <span className="text-xs">{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
