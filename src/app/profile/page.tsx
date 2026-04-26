'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { User, Phone, Mail, Shield, Loader2, Camera, Save, CheckCircle, AlertCircle } from 'lucide-react';

interface UserProfile {
  id: number;
  email: string;
  phone: string | null;
  nickname: string | null;
  avatar_url: string | null;
  member_type: string;
  member_expire_at: string | null;
  role: string;
  is_verified: boolean;
  created_at: string;
}

export default function ProfilePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 编辑表单
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    nickname: '',
    phone: '',
  });

  // 加载用户信息
  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/auth/user');
      const data = await res.json();
      
      // 未登录，跳转到登录页
      if (!data.success || !data.user) {
        window.location.href = '/auth';
        return;
      }
      
      setUser(data.user);
      setEditForm({
        nickname: data.user.nickname || '',
        phone: data.user.phone || '',
      });
    } catch (error) {
      console.error('Load profile error:', error);
      window.location.href = '/auth';
    } finally {
      setLoading(false);
    }
  };

  // 保存修改
  const handleSave = async () => {
    if (!editForm.nickname.trim()) {
      setMessage({ type: 'error', text: '请输入昵称' });
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname: editForm.nickname.trim(),
          phone: editForm.phone.trim() || null,
        }),
      });

      const result = await res.json();

      if (result.success) {
        setMessage({ type: 'success', text: '修改成功！' });
        setEditDialogOpen(false);
        await loadUserProfile();
        setTimeout(() => setMessage(null), 3000);
      } else {
        setMessage({ type: 'error', text: result.error || '保存失败' });
      }
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || '保存失败' });
    } finally {
      setSaving(false);
    }
  };

  // 获取用户角色标签
  const getRoleBadge = (role: string) => {
    const badges: Record<string, { text: string; color: string }> = {
      user: { text: '普通用户', color: 'bg-gray-100 text-gray-700' },
      member: { text: '会员用户', color: 'bg-yellow-100 text-yellow-700' },
      admin: { text: '管理员', color: 'bg-red-100 text-red-700' },
      partner: { text: '合伙人', color: 'bg-purple-100 text-purple-700' },
    };
    return badges[role] || badges.user;
  };

  // 获取会员类型标签
  const getMemberBadge = (type: string) => {
    const badges: Record<string, { text: string; color: string }> = {
      free: { text: '免费用户', color: 'bg-gray-100 text-gray-600' },
      basic: { text: '基础会员', color: 'bg-blue-100 text-blue-700' },
      vip: { text: 'VIP会员', color: 'bg-gradient-to-r from-yellow-400 to-orange-400 text-white' },
    };
    return badges[type] || badges.free;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <p className="text-gray-600">请先登录</p>
            <Button className="mt-4" onClick={() => window.location.href = '/auth'}>
              去登录
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const roleBadge = getRoleBadge(user.role);
  const memberBadge = getMemberBadge(user.member_type);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div 
                className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-lg cursor-pointer"
                onClick={() => setEditDialogOpen(true)}
              >
                {user.nickname?.charAt(0) || user.email?.charAt(0) || 'U'}
              </div>
              <div>
                <h1 className="text-lg font-semibold">{user.nickname || '未设置昵称'}</h1>
                <p className="text-sm text-gray-500">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${memberBadge.color}`}>
                {memberBadge.text}
              </span>
              {user.role === 'admin' || user.role === 'partner' ? (
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${roleBadge.color}`}>
                  {roleBadge.text}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 消息提示 */}
        {message && (
          <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
            message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          }`}>
            {message.type === 'success' ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
            {message.text}
          </div>
        )}

        {/* 基本信息 */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-blue-600" />
              基本信息
            </CardTitle>
            <CardDescription>您的账户基本信息</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between py-3 border-b">
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-gray-400" />
                <span className="text-gray-600">邮箱</span>
              </div>
              <span className="text-gray-900">{user.email}</span>
            </div>
            <div className="flex items-center justify-between py-3 border-b">
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-gray-400" />
                <span className="text-gray-600">手机号</span>
              </div>
              <span className="text-gray-900">{user.phone || '未绑定'}</span>
            </div>
            <div className="flex items-center justify-between py-3 border-b">
              <div className="flex items-center gap-3">
                <User className="w-5 h-5 text-gray-400" />
                <span className="text-gray-600">昵称</span>
              </div>
              <span className="text-gray-900">{user.nickname || '未设置'}</span>
            </div>
            <div className="flex items-center justify-between py-3">
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-gray-400" />
                <span className="text-gray-600">认证状态</span>
              </div>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                user.is_verified ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
              }`}>
                {user.is_verified ? '已认证' : '未认证'}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* 会员信息 */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-yellow-500" />
              会员信息
            </CardTitle>
            <CardDescription>您的会员等级和服务期限</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between py-3 border-b">
              <span className="text-gray-600">会员类型</span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${memberBadge.color}`}>
                {memberBadge.text}
              </span>
            </div>
            {user.member_expire_at && (
              <div className="flex items-center justify-between py-3">
                <span className="text-gray-600">到期时间</span>
                <span className="text-gray-900">
                  {new Date(user.member_expire_at).toLocaleDateString('zh-CN')}
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 权限信息 */}
        {user.role === 'admin' || user.role === 'partner' ? (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-purple-600" />
                后台权限
              </CardTitle>
              <CardDescription>您的管理后台访问权限</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${roleBadge.color}`}>
                    {roleBadge.text}
                  </span>
                  <span className="text-purple-700 text-sm">
                    您可以访问管理后台
                  </span>
                </div>
                <Button 
                  variant="default"
                  className="bg-purple-600 hover:bg-purple-700"
                  onClick={() => window.location.href = '/admin'}
                >
                  进入管理后台
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {/* 操作按钮 */}
        <div className="flex gap-4">
          <Button 
            className="flex-1 bg-blue-600 hover:bg-blue-700"
            onClick={() => setEditDialogOpen(true)}
          >
            <User className="w-4 h-4 mr-2" />
            编辑资料
          </Button>
          <Button 
            variant="outline"
            onClick={async () => {
              await fetch('/api/auth/logout', { method: 'POST' });
              window.location.href = '/';
            }}
          >
            退出登录
          </Button>
        </div>
      </main>

      {/* 编辑弹窗 */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑个人资料</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="nickname">昵称 *</Label>
              <Input
                id="nickname"
                value={editForm.nickname}
                onChange={(e) => setEditForm({ ...editForm, nickname: e.target.value })}
                placeholder="请输入昵称"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="phone">手机号</Label>
              <Input
                id="phone"
                type="tel"
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                placeholder="请输入手机号"
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  保存中...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  保存
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
