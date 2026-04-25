# 项目上下文

### 版本技术栈

- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI 组件**: shadcn/ui (基于 Radix UI)
- **Styling**: Tailwind CSS 4
- **数据库**: Supabase (PostgreSQL)
- **AI**: 豆包大模型 (流式输出)

## 项目说明

这是一个**培训行业智能问答平台**，具备以下功能：

### 核心功能
1. **智能问答**：基于知识库的 RAG（检索增强生成）问答
2. **流式响应**：打字机式输出体验
3. **多轮对话**：支持上下文连续对话
4. **知识库管理**：CRUD 文档管理

### 技术架构
```
前端 (Next.js) → 后端 API → Supabase (知识库) + 豆包 LLM
```

## 目录结构

```
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── chat/route.ts        # 问答 API (流式输出)
│   │   │   ├── documents/route.ts   # 知识库管理 API
│   │   │   ├── conversations/route.ts # 会话管理 API
│   │   │   ├── prompts/            # 提示词管理 API
│   │   │   ├── auth/               # 用户认证 API
│   │   │   ├── upload/route.ts     # 文件上传 API
│   │   │   └── users/              # 用户管理 API
│   │   ├── admin/
│   │   │   ├── page.tsx            # 管理后台首页
│   │   │   ├── documents/          # 知识库管理
│   │   │   ├── prompts/            # 提示词管理
│   │   │   └── users/              # 用户管理
│   │   ├── auth/page.tsx           # 登录注册页
│   │   └── page.tsx                # 首页
│   ├── components/
│   │   └── chat/
│   │       └── ChatInterface.tsx   # 问答界面组件
│   ├── storage/
│   │   └── database/
│   │       └── shared/
│   │           └── schema.ts       # 数据库表结构
│   └── types/
│       └── chat.ts                 # 类型定义
```

## 数据库表结构

### documents (知识库文档)
| 字段 | 类型 | 说明 |
|------|------|------|
| id | serial | 主键 |
| title | varchar(255) | 标题 |
| content | text | 内容 |
| category | varchar(100) | 分类 |
| embedding | text | 向量（预留） |
| created_at | timestamp | 创建时间 |
| updated_at | timestamp | 更新时间 |

### conversations (对话会话)
| 字段 | 类型 | 说明 |
|------|------|------|
| id | serial | 主键 |
| session_id | varchar(36) | 会话ID (UUID) |
| title | varchar(255) | 对话标题 |
| created_at | timestamp | 创建时间 |
| updated_at | timestamp | 更新时间 |

### messages (消息记录)
| 字段 | 类型 | 说明 |
|------|------|------|
| id | serial | 主键 |
| conversation_id | integer | 关联会话 |
| role | varchar(20) | user/assistant |
| content | text | 消息内容 |
| created_at | timestamp | 创建时间 |

### users (用户表)
| 字段 | 类型 | 说明 |
|------|------|------|
| id | serial | 主键 |
| email | varchar(255) | 邮箱 |
| phone | varchar(20) | 手机号 |
| password_hash | varchar(255) | 密码哈希 |
| nickname | varchar(100) | 昵称 |
| avatar_url | text | 头像URL |
| wechat_openid | varchar(100) | 微信openid |
| wechat_unionid | varchar(100) | 微信unionid |
| member_type | varchar(20) | 会员类型 (free/basic/vip) |
| member_expire_at | timestamp | 会员过期时间 |
| is_verified | boolean | 是否认证 |
| is_active | boolean | 是否启用 |
| login_count | integer | 登录次数 |
| last_login_at | timestamp | 最后登录时间 |
| created_at | timestamp | 创建时间 |

### sms_codes (短信验证码表)
| 字段 | 类型 | 说明 |
|------|------|------|
| id | serial | 主键 |
| phone | varchar(20) | 手机号 |
| code | varchar(10) | 验证码 |
| type | varchar(20) | 类型 (login/register/bind_phone/reset_password) |
| used | boolean | 是否已使用 |
| expires_at | timestamp | 过期时间 |
| created_at | timestamp | 创建时间 |

## API 接口

### 用户认证 API

#### POST /api/auth/register - 用户注册
```json
Request: { "email": "xxx", "password": "xxx", "phone": "xxx", "code": "xxx" }
Response: { "success": true, "data": { "user": {...}, "token": "xxx" } }
```

#### POST /api/auth/login - 密码登录
```json
Request: { "email": "xxx", "password": "xxx" }
Response: { "success": true, "data": { "user": {...}, "token": "xxx" } }
```

#### POST /api/auth/sms-login - 短信验证码登录
```json
Request: { "phone": "xxx", "code": "xxx" }
Response: { "success": true, "data": { "user": {...}, "token": "xxx" } }
```

#### POST /api/auth/sms - 发送短信验证码
```json
Request: { "phone": "xxx", "type": "login|register" }
Response: { "success": true, "data": { "message": "xxx" } }
```

#### POST /api/auth/wechat - 微信登录
```json
GET: 获取微信授权链接
POST: 微信回调处理，返回用户信息
```

#### POST /api/auth/logout - 登出

#### GET /api/auth/user - 获取当前用户

### POST /api/chat
发送消息并获取流式响应
```json
Request: { "message": "问题内容", "session_id": "可选" }
Response: SSE 流式输出
```

### POST /api/upload
上传文档并自动提取内容
```json
Request: multipart/form-data
- file: 文件 (PDF/Word/Excel/TXT)
- title: 标题 (可选)
- category: 分类 (可选)

Response: {
  "success": true,
  "data": {
    "id": 1,
    "title": "文档标题",
    "category": "分类",
    "file_url": "https://...",
    "content_length": 1234
  }
}
```

### GET /api/documents
获取知识库列表

### POST /api/documents
创建知识库文档
```json
Request: { "title": "标题", "content": "内容", "category": "分类" }
```

### GET /api/conversations
获取会话列表

## 开发命令

- `pnpm dev` - 启动开发服务器 (端口 5000)
- `pnpm build` - 构建生产版本
- `pnpm start` - 启动生产服务器
- `coze-coding-ai db generate-models` - 同步数据库模型
- `coze-coding-ai db upgrade` - 同步表结构到数据库

## 包管理规范

**仅允许使用 pnpm** 作为包管理器。
