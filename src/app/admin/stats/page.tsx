'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, BarChart3, MessageSquare, Coins, TrendingUp, Calendar, RefreshCw, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DailyStats {
  date: string;
  conversations: number;
  user_messages: number;
  assistant_messages: number;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
}

interface Stats {
  daily: DailyStats[];
  totals: DailyStats;
  today: DailyStats;
}

function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(2) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(2) + 'K';
  }
  return num.toString();
}

export default function StatsPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDays, setSelectedDays] = useState(7);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    loadStats();
  }, [selectedDays]);

  const loadStats = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/stats/usage?days=${selectedDays}`);
      const data = await res.json();
      if (data.data) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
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
              <BarChart3 className="w-6 h-6 text-blue-600" />
              <h1 className="text-xl font-semibold">Token 使用统计</h1>
            </div>
            <Button variant="outline" size="icon" onClick={loadStats} disabled={loading}>
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 时间筛选 */}
        <div className="flex gap-2 mb-6">
          {[7, 14, 30].map(days => (
            <Button
              key={days}
              variant={selectedDays === days ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedDays(days)}
            >
              近 {days} 天
            </Button>
          ))}
        </div>

        {/* 今日统计 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium opacity-90 flex items-center gap-2">
                <Coins className="w-4 h-4" />
                今日 Token 总消耗
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{formatNumber(stats?.today.total_tokens || 0)}</div>
              <p className="text-xs opacity-80 mt-1">
                输入: {formatNumber(stats?.today.input_tokens || 0)} | 输出: {formatNumber(stats?.today.output_tokens || 0)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                今日对话次数
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats?.today.conversations || 0}</div>
              <p className="text-xs text-gray-500 mt-1">
                用户消息: {stats?.today.user_messages || 0} | AI回复: {stats?.today.assistant_messages || 0}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                累计 Token 总消耗
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{formatNumber(stats?.totals.total_tokens || 0)}</div>
              <p className="text-xs text-gray-500 mt-1">
                近 {selectedDays} 天统计
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                累计对话次数
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats?.totals.conversations || 0}</div>
              <p className="text-xs text-gray-500 mt-1">
                总消息: {((stats?.totals.user_messages || 0) + (stats?.totals.assistant_messages || 0))}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* 每日趋势图表 */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>每日 Token 消耗趋势</CardTitle>
            <CardDescription>近 {selectedDays} 天的 Token 消耗情况</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
              </div>
            ) : (
              <div className="space-y-4">
                {/* 简化柱状图 */}
                <div className="flex items-end justify-between gap-2 h-48">
                  {stats?.daily.slice().reverse().map((day, index) => {
                    const maxTokens = Math.max(...(stats?.daily.map(d => d.total_tokens) || [1]));
                    const height = maxTokens > 0 ? (day.total_tokens / maxTokens) * 100 : 0;
                    const isToday = mounted && day.date === new Date().toISOString().split('T')[0];
                    
                    return (
                      <div key={day.date} className="flex-1 flex flex-col items-center gap-2">
                        <div className="w-full flex-1 flex items-end">
                          <div 
                            className={cn(
                              "w-full rounded-t transition-all hover:opacity-80",
                              isToday ? "bg-blue-500" : "bg-blue-300"
                            )}
                            style={{ height: `${Math.max(height, 2)}%` }}
                            title={`${day.date}: ${formatNumber(day.total_tokens)} tokens`}
                          />
                        </div>
                        <span className="text-xs text-gray-500">
                          {day.date.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* 图例 */}
                <div className="flex items-center justify-center gap-6 text-xs text-gray-500">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-blue-300" />
                    历史
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-blue-500" />
                    今日
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 每日详细数据 */}
        <Card>
          <CardHeader>
            <CardTitle>每日详细数据</CardTitle>
            <CardDescription>各天的详细使用统计</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">日期</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">对话次数</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">用户消息</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">AI回复</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">输入Token</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">输出Token</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">总计</th>
                  </tr>
                </thead>
                <tbody>
                  {stats?.daily.map(day => (
                    <tr key={day.date} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          {day.date}
                          {mounted && day.date === new Date().toISOString().split('T')[0] && (
                            <span className="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded">今日</span>
                          )}
                        </div>
                      </td>
                      <td className="text-right py-3 px-4 text-sm">{day.conversations}</td>
                      <td className="text-right py-3 px-4 text-sm">{day.user_messages}</td>
                      <td className="text-right py-3 px-4 text-sm">{day.assistant_messages}</td>
                      <td className="text-right py-3 px-4 text-sm text-blue-600">{formatNumber(day.input_tokens)}</td>
                      <td className="text-right py-3 px-4 text-sm text-green-600">{formatNumber(day.output_tokens)}</td>
                      <td className="text-right py-3 px-4 text-sm font-medium">{formatNumber(day.total_tokens)}</td>
                    </tr>
                  ))}
                </tbody>
                {stats && stats.totals && (
                  <tfoot>
                    <tr className="bg-gray-50 font-medium">
                      <td className="py-3 px-4 text-sm">合计</td>
                      <td className="text-right py-3 px-4 text-sm">{stats.totals.conversations}</td>
                      <td className="text-right py-3 px-4 text-sm">{stats.totals.user_messages}</td>
                      <td className="text-right py-3 px-4 text-sm">{stats.totals.assistant_messages}</td>
                      <td className="text-right py-3 px-4 text-sm text-blue-600">{formatNumber(stats.totals.input_tokens)}</td>
                      <td className="text-right py-3 px-4 text-sm text-green-600">{formatNumber(stats.totals.output_tokens)}</td>
                      <td className="text-right py-3 px-4 text-sm">{formatNumber(stats.totals.total_tokens)}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </CardContent>
        </Card>

        {/* 成本估算 */}
        <Card className="mt-6 bg-yellow-50 border-yellow-200">
          <CardContent className="p-4">
            <h3 className="font-medium text-yellow-900 mb-2">💰 成本估算（参考）</h3>
            <div className="text-sm text-yellow-800 space-y-1">
              <p>• 豆包模型约 ¥0.0015 / 1K 输入 Token</p>
              <p>• 豆包模型约 ¥0.002 / 1K 输出 Token</p>
              <p className="font-medium mt-2">
                当前消耗约: ¥{(stats?.totals.total_tokens || 0) * 0.002 / 1000 * 1.33}
              </p>
              <p className="text-xs">（实际费用以火山引擎账单为准）</p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
