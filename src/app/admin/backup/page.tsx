'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
  Download, 
  Upload, 
  Database, 
  FileJson, 
  CheckCircle, 
  AlertCircle, 
  Loader2,
  RefreshCw,
  Trash2
} from 'lucide-react';

export default function BackupPage() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [backupData, setBackupData] = useState<{
    tables: {
      users: unknown[];
      documents: unknown[];
      conversations: unknown[];
      messages: unknown[];
      prompt_templates: unknown[];
      prompt_versions: unknown[];
      courses: unknown[];
    };
    created_at: string;
  } | null>(null);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [restoreOptions, setRestoreOptions] = useState({ merge: true });

  // 导出数据
  const handleExport = async () => {
    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch('/api/backup', {
        method: 'GET',
      });

      const result = await response.json();

      if (result.success) {
        // 创建下载
        const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = result.filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        setBackupData(result.data);
        setMessage({ type: 'success', text: '数据导出成功！请保存下载的文件。' });
      } else {
        setMessage({ type: 'error', text: result.error || '导出失败' });
      }
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || '导出失败' });
    } finally {
      setLoading(false);
    }
  };

  // 导入数据
  const handleImport = async () => {
    if (!restoreFile) {
      setMessage({ type: 'error', text: '请先选择要恢复的备份文件' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const text = await restoreFile.text();
      const backup = JSON.parse(text);

      const response = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          backup,
          options: restoreOptions,
        }),
      });

      const result = await response.json();

      if (result.success) {
        const results = result.results;
        const totalImported = Object.values(results).reduce((sum: number, r: any) => sum + r.imported, 0);
        const totalSkipped = Object.values(results).reduce((sum: number, r: any) => sum + r.skipped, 0);

        setMessage({
          type: 'success',
          text: `恢复完成！新增 ${totalImported} 条记录，跳过 ${totalSkipped} 条已有记录。`,
        });
      } else {
        setMessage({ type: 'error', text: result.error || '恢复失败' });
      }
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || '恢复失败，请检查文件格式' });
    } finally {
      setLoading(false);
    }
  };

  // 预览备份文件内容
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setRestoreFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target?.result as string);
          setBackupData(data);
        } catch {
          setBackupData(null);
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Database className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-xl font-bold">数据备份与恢复</h1>
                <p className="text-sm text-gray-500">保障您的数据安全</p>
              </div>
            </div>
            <a href="/admin">
              <Button variant="outline" size="sm">
                返回后台
              </Button>
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 提示信息 */}
        <Alert className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>重要提示</AlertTitle>
          <AlertDescription>
            <ul className="list-disc list-inside space-y-1 mt-2 text-sm">
              <li>部署前请先导出数据备份</li>
              <li>部署后如数据丢失，可通过导入备份文件恢复</li>
              <li>建议定期手动备份重要数据</li>
            </ul>
          </AlertDescription>
        </Alert>

        {/* 数据导出 */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="w-5 h-5" />
              数据导出
            </CardTitle>
            <CardDescription>
              导出所有数据为 JSON 文件，包括：用户、文档、课程、提示词等
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={handleExport} 
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  导出中...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  导出所有数据
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* 数据导入 */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5" />
              数据恢复
            </CardTitle>
            <CardDescription>
              从备份文件恢复数据
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* 文件选择 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                选择备份文件
              </label>
              <input
                type="file"
                accept=".json"
                onChange={handleFileSelect}
                className="block w-full text-sm text-gray-500
                  file:mr-4 file:py-2 file:px-4
                  file:rounded-md file:border-0
                  file:text-sm file:font-semibold
                  file:bg-blue-50 file:text-blue-700
                  hover:file:bg-blue-100"
              />
            </div>

            {/* 导入选项 */}
            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={restoreOptions.merge}
                  onChange={(e) => setRestoreOptions({ merge: e.target.checked })}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">
                  合并模式（勾选：跳过已有数据；不勾选：覆盖更新已有数据）
                </span>
              </label>
            </div>

            {/* 预览信息 */}
            {backupData && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-sm mb-2">备份文件预览：</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                  <div className="bg-white p-2 rounded">
                    <span className="text-gray-500">用户：</span>
                    <span className="font-medium">{backupData.tables?.users?.length || 0}</span>
                  </div>
                  <div className="bg-white p-2 rounded">
                    <span className="text-gray-500">文档：</span>
                    <span className="font-medium">{backupData.tables?.documents?.length || 0}</span>
                  </div>
                  <div className="bg-white p-2 rounded">
                    <span className="text-gray-500">课程：</span>
                    <span className="font-medium">{backupData.tables?.courses?.length || 0}</span>
                  </div>
                  <div className="bg-white p-2 rounded">
                    <span className="text-gray-500">提示词：</span>
                    <span className="font-medium">{backupData.tables?.prompt_templates?.length || 0}</span>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  备份时间：{new Date(backupData.created_at).toLocaleString('zh-CN')}
                </p>
              </div>
            )}

            <Button 
              onClick={handleImport} 
              disabled={loading || !restoreFile}
              variant="outline"
              className="border-blue-600 text-blue-600 hover:bg-blue-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  恢复中...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  恢复数据
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* 消息提示 */}
        {message && (
          <Alert variant={message.type === 'error' ? 'destructive' : 'default'} className="mb-6">
            {message.type === 'success' ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            <AlertTitle>{message.type === 'success' ? '成功' : '错误'}</AlertTitle>
            <AlertDescription>{message.text}</AlertDescription>
          </Alert>
        )}

        {/* 使用说明 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">使用流程</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  1
                </div>
                <div>
                  <h4 className="font-medium">部署前备份</h4>
                  <p className="text-sm text-gray-500">在部署新版本前，点击"导出所有数据"下载备份文件</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  2
                </div>
                <div>
                  <h4 className="font-medium">部署新版本</h4>
                  <p className="text-sm text-gray-500">完成新版本的部署</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  3
                </div>
                <div>
                  <h4 className="font-medium">检查数据</h4>
                  <p className="text-sm text-gray-500">如果发现数据丢失，进入数据恢复页面</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  4
                </div>
                <div>
                  <h4 className="font-medium">恢复数据</h4>
                  <p className="text-sm text-gray-500">上传之前下载的备份文件，点击"恢复数据"</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
