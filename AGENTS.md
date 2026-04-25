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
│   │   │   └── conversations/route.ts # 会话管理 API
│   │   └── page.tsx                  # 主页面
│   ├── components/
│   │   └── chat/
│   │       └── ChatInterface.tsx     # 问答界面组件
│   ├── storage/
│   │   └── database/
│   │       └── shared/
│   │           └── schema.ts        # 数据库表结构
│   └── types/
│       └── chat.ts                  # 类型定义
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

## API 接口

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
