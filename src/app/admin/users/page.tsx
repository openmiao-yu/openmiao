'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ArrowLeft, Search, Users, User, Phone, Mail, Calendar, Shield, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface User {
  id: number;
  email: string | null;
  phone: string | null;
  nickname: string | null;
  avatar_url: string | null;
  member_type: string;
  member_expire_at: string | null;
  is_verified: boolean;
  is_active: boolean;
  login_count: number;
  last_login_at: string | null;
  last_login_ip: string | null;
  created_at: string;
}

interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

const MEMBER_TYPE_LABELS: Record<string, { label: string; color: string }> = {
  free: { label: '免费', color: 'bg-gray-100 text-gray-600' },
  basic: { label: '基础', color: 'bg-blue-100 text-blue-600' },
  vip: { label: 'VIP', color: 'bg-yellow-100 text-yellow-600' },
};

export default function UsersAdminPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, pageSize: 20, total: 0, totalPages: 0 });
  const [searchKeyword, setSearchKeyword] = useState('');
  const [memberTypeFilter, setMemberTypeFilter] = useState<string>('all');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    loadUsers();
  }, [pagination.page, searchKeyword, memberTypeFilter]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        pageSize: pagination.pageSize.toString(),
      });
      if (searchKeyword) params.set('keyword', searchKeyword);
      if (memberTypeFilter !== 'all') params.set('memberType', memberTypeFilter);

      const res = await fetch(`/api/users?${params}`);
      const data = await res.json();

      if (data.data) {
        setUsers(data.data);
        setPagination(data.pagination);
      }
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setPagination({ ...pagination, page: 1 });
    loadUsers();
  };

  const viewUserDetail = async (user: User) => {
    setSelectedUser(user);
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
              <Users className="w-6 h-6 text-blue-600" />
              <h1 className="text-xl font-semibold">用户管理</h1>
            </div>
            <Badge variant="outline" className="bg-blue-50">
              共 {pagination.total} 位用户
            </Badge>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 搜索和筛选 */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="搜索邮箱、手机号、昵称..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="pl-10"
                />
              </div>
              <Select value={memberTypeFilter} onValueChange={(v) => {
                setMemberTypeFilter(v);
                setPagination({ ...pagination, page: 1 });
              }}>
                <SelectTrigger className="w-full md:w-40">
                  <SelectValue placeholder="会员类型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部类型</SelectItem>
                  <SelectItem value="free">免费</SelectItem>
                  <SelectItem value="basic">基础</SelectItem>
                  <SelectItem value="vip">VIP</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={handleSearch}>搜索</Button>
            </div>
          </CardContent>
        </Card>

        {/* 用户列表 */}
        <Card>
          <CardHeader>
            <CardTitle>用户列表</CardTitle>
            <CardDescription>
              管理平台注册用户
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>暂无用户数据</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>用户</TableHead>
                      <TableHead>联系方式</TableHead>
                      <TableHead>会员类型</TableHead>
                      <TableHead>登录次数</TableHead>
                      <TableHead>注册时间</TableHead>
                      <TableHead>操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map(user => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                              <User className="w-4 h-4 text-blue-600" />
                            </div>
                            <div>
                              <p className="font-medium">{user.nickname || '未设置昵称'}</p>
                              <p className="text-xs text-gray-500">ID: {user.id}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm space-y-1">
                            {user.email && (
                              <p className="flex items-center gap-1 text-gray-600">
                                <Mail className="w-3 h-3" />
                                {user.email}
                              </p>
                            )}
                            {user.phone && (
                              <p className="flex items-center gap-1 text-gray-600">
                                <Phone className="w-3 h-3" />
                                {user.phone}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={MEMBER_TYPE_LABELS[user.member_type]?.color || ''}>
                            {MEMBER_TYPE_LABELS[user.member_type]?.label || user.member_type}
                          </Badge>
                        </TableCell>
                        <TableCell>{user.login_count}</TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {new Date(user.created_at).toLocaleDateString('zh-CN')}
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => viewUserDetail(user)}>
                            查看
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {/* 分页 */}
                {pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4">
                    <p className="text-sm text-gray-500">
                      第 {pagination.page} / {pagination.totalPages} 页，共 {pagination.total} 条
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
                        disabled={pagination.page <= 1}
                      >
                        上一页
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
                        disabled={pagination.page >= pagination.totalPages}
                      >
                        下一页
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </main>

      {/* 用户详情弹窗 */}
      <Dialog open={!!selectedUser} onOpenChange={() => setSelectedUser(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>用户详情</DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
                  <User className="w-8 h-8 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">{selectedUser.nickname || '未设置昵称'}</h3>
                  <Badge className={MEMBER_TYPE_LABELS[selectedUser.member_type]?.color || ''}>
                    {MEMBER_TYPE_LABELS[selectedUser.member_type]?.label || selectedUser.member_type}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">用户ID</p>
                  <p className="font-medium">{selectedUser.id}</p>
                </div>
                <div>
                  <p className="text-gray-500">注册时间</p>
                  <p className="font-medium">{new Date(selectedUser.created_at).toLocaleString('zh-CN')}</p>
                </div>
                <div>
                  <p className="text-gray-500">邮箱</p>
                  <p className="font-medium">{selectedUser.email || '-'}</p>
                </div>
                <div>
                  <p className="text-gray-500">手机号</p>
                  <p className="font-medium">{selectedUser.phone || '-'}</p>
                </div>
                <div>
                  <p className="text-gray-500">登录次数</p>
                  <p className="font-medium">{selectedUser.login_count}</p>
                </div>
                <div>
                  <p className="text-gray-500">最后登录</p>
                  <p className="font-medium">
                    {selectedUser.last_login_at 
                      ? new Date(selectedUser.last_login_at).toLocaleString('zh-CN')
                      : '-'
                    }
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-gray-500">最后登录IP</p>
                  <p className="font-medium">{selectedUser.last_login_ip || '-'}</p>
                </div>
              </div>

              <div className="flex gap-2">
                {selectedUser.is_verified && (
                  <Badge variant="outline" className="bg-green-50 text-green-600">
                    <Shield className="w-3 h-3 mr-1" />
                    已认证
                  </Badge>
                )}
                {selectedUser.is_active ? (
                  <Badge variant="outline" className="bg-blue-50 text-blue-600">正常</Badge>
                ) : (
                  <Badge variant="outline" className="bg-red-50 text-red-600">已禁用</Badge>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
