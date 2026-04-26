'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Shield, UserCog, Loader2, Check, X, Users } from 'lucide-react';

interface User {
  id: number;
  email: string;
  phone: string | null;
  nickname: string | null;
  role: string;
  member_type: string;
  is_verified: boolean;
  created_at: string;
}

interface Permission {
  id: number;
  permission_key: string;
  permission_name: string;
  description: string;
  category: string;
}

export default function UsersAdminPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [userPermissions, setUserPermissions] = useState<string[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadUsers();
    loadPermissions();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/users');
      const data = await res.json();
      setUsers(data.data || []);
    } catch (error) {
      console.error('Load users error:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPermissions = async () => {
    try {
      const res = await fetch('/api/admin/permissions');
      const data = await res.json();
      setPermissions(data.data || []);
    } catch (error) {
      console.error('Load permissions error:', error);
    }
  };

  const loadUserPermissions = async (userId: number) => {
    try {
      const res = await fetch(`/api/admin/user-permissions?userId=${userId}`);
      const data = await res.json();
      setUserPermissions(data.data || []);
    } catch (error) {
      console.error('Load user permissions error:', error);
    }
  };

  const openPermissionDialog = async (user: User) => {
    setSelectedUser(user);
    await loadUserPermissions(user.id);
    setDialogOpen(true);
  };

  const togglePermission = (permKey: string) => {
    setUserPermissions(prev => 
      prev.includes(permKey) 
        ? prev.filter(p => p !== permKey)
        : [...prev, permKey]
    );
  };

  const savePermissions = async () => {
    if (!selectedUser) return;

    setSaving(true);
    try {
      const res = await fetch('/api/admin/user-permissions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUser.id,
          permissions: userPermissions,
        }),
      });

      if (res.ok) {
        setDialogOpen(false);
        loadUsers();
      }
    } catch (error) {
      console.error('Save permissions error:', error);
    } finally {
      setSaving(false);
    }
  };

  const updateUserRole = async (userId: number, newRole: string) => {
    try {
      const res = await fetch('/api/users/role', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role: newRole }),
      });

      if (res.ok) {
        loadUsers();
      }
    } catch (error) {
      console.error('Update role error:', error);
    }
  };

  // 按角色筛选
  const filteredUsers = users.filter(user => {
    const keyword = searchKeyword.toLowerCase();
    const matchSearch = !keyword || 
      user.email?.toLowerCase().includes(keyword) ||
      user.nickname?.toLowerCase().includes(keyword) ||
      user.phone?.includes(keyword);
    return matchSearch;
  });

  const getRoleBadge = (role: string) => {
    const badges: Record<string, { text: string; color: string }> = {
      user: { text: '普通用户', color: 'bg-gray-100 text-gray-700' },
      member: { text: '会员用户', color: 'bg-yellow-100 text-yellow-700' },
      admin: { text: '管理员', color: 'bg-red-100 text-red-700' },
      partner: { text: '合伙人', color: 'bg-purple-100 text-purple-700' },
    };
    return badges[role] || badges.user;
  };

  // 按分类分组权限
  const groupedPermissions = permissions.reduce((acc, perm) => {
    const cat = perm.category || '其他';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(perm);
    return acc;
  }, {} as Record<string, Permission[]>);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Users className="w-6 h-6 text-blue-600" />
              <h1 className="text-xl font-semibold">用户管理</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="搜索用户..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="pl-9 w-64"
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Card>
          <CardHeader>
            <CardTitle>用户列表</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>用户</TableHead>
                    <TableHead>角色</TableHead>
                    <TableHead>会员类型</TableHead>
                    <TableHead>认证</TableHead>
                    <TableHead>注册时间</TableHead>
                    <TableHead>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map(user => {
                    const roleBadge = getRoleBadge(user.role);
                    return (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{user.nickname || '未设置昵称'}</p>
                            <p className="text-sm text-gray-500">{user.email}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <select
                            value={user.role}
                            onChange={(e) => updateUserRole(user.id, e.target.value)}
                            className="text-sm border rounded px-2 py-1"
                          >
                            <option value="user">普通用户</option>
                            <option value="member">会员用户</option>
                            <option value="admin">管理员</option>
                            <option value="partner">合伙人</option>
                          </select>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{user.member_type || 'free'}</Badge>
                        </TableCell>
                        <TableCell>
                          {user.is_verified ? (
                            <Check className="w-5 h-5 text-green-500" />
                          ) : (
                            <X className="w-5 h-5 text-gray-300" />
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {new Date(user.created_at).toLocaleDateString('zh-CN')}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openPermissionDialog(user)}
                          >
                            <UserCog className="w-4 h-4 mr-1" />
                            权限
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>

      {/* 权限分配弹窗 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              分配权限 - {selectedUser?.nickname || selectedUser?.email}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            {Object.entries(groupedPermissions).map(([category, perms]) => (
              <div key={category}>
                <h3 className="font-medium text-gray-700 mb-3">{category}</h3>
                <div className="space-y-2">
                  {perms.map(perm => (
                    <label
                      key={perm.permission_key}
                      className="flex items-start gap-3 p-3 rounded-lg border hover:bg-gray-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={userPermissions.includes(perm.permission_key)}
                        onChange={() => togglePermission(perm.permission_key)}
                        className="mt-1 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <div>
                        <p className="font-medium">{perm.permission_name}</p>
                        <p className="text-sm text-gray-500">{perm.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={savePermissions} disabled={saving}>
              {saving ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
