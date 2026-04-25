import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import { randomUUID } from 'crypto';

export const runtime = 'nodejs';
export const maxDuration = 60;

// 提取关键词（简单分词）
function extractKeywords(text: string): string[] {
  // 移除标点符号，分割成词语
  const words = text
    .replace(/[，。！？、：；""''【】《》（）]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 1); // 过滤单字
  
  // 常见的停用词
  const stopWords = ['这个', '那个', '什么', '怎么', '如何', '请问', '能不能', '可以', '有没有', '是不是', '为什么', '哪里', '哪些', '一个', '一下', '一些'];
  
  return words.filter(w => !stopWords.includes(w)).slice(0, 10); // 最多取10个关键词
}

// 计算相关性分数（简单的关键词匹配）
function calculateRelevance(doc: { title: string; content: string }, keywords: string[]): number {
  let score = 0;
  const text = (doc.title + ' ' + doc.content).toLowerCase();
  
  for (const keyword of keywords) {
    const lowerKeyword = keyword.toLowerCase();
    if (doc.title.toLowerCase().includes(lowerKeyword)) {
      score += 3; // 标题中匹配权重更高
    }
    // 统计在内容中出现的次数
    const regex = new RegExp(lowerKeyword, 'gi');
    const matches = text.match(regex);
    if (matches) {
      score += matches.length;
    }
  }
  
  return score;
}

export async function POST(request: NextRequest) {
  try {
    const { message, session_id } = await request.json();

    if (!message || typeof message !== 'string') {
      return NextResponse.json({ error: '消息内容不能为空' }, { status: 400 });
    }

    const supabase = getSupabaseClient();
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);

    // 获取或创建会话
    let currentSessionId = session_id;
    let conversationId: number | null = null;

    if (!currentSessionId) {
      currentSessionId = randomUUID();
      const { data, error } = await supabase
        .from('conversations')
        .insert({ session_id: currentSessionId, title: message.slice(0, 50) })
        .select()
        .single();

      if (error) throw new Error(`创建会话失败: ${error.message}`);
      conversationId = data.id;
    } else {
      const { data, error } = await supabase
        .from('conversations')
        .select('id')
        .eq('session_id', currentSessionId)
        .maybeSingle();

      if (error) throw new Error(`查询会话失败: ${error.message}`);
      if (!data) {
        currentSessionId = randomUUID();
        const { data: newConv, error: newErr } = await supabase
          .from('conversations')
          .insert({ session_id: currentSessionId, title: message.slice(0, 50) })
          .select()
          .single();

        if (newErr) throw new Error(`创建会话失败: ${newErr.message}`);
        conversationId = newConv.id;
      } else {
        conversationId = data.id;
      }
    }

    // 保存用户消息
    const { error: userMsgErr } = await supabase
      .from('messages')
      .insert({ conversation_id: conversationId, role: 'user', content: message });

    if (userMsgErr) throw new Error(`保存用户消息失败: ${userMsgErr.message}`);

    // 获取对话历史
    const { data: historyData, error: historyErr } = await supabase
      .from('messages')
      .select('role, content')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (historyErr) throw new Error(`获取对话历史失败: ${historyErr.message}`);

    // ========== 改进的 RAG 检索 ==========
    // 1. 提取用户问题的关键词
    const keywords = extractKeywords(message);
    
    // 2. 获取所有知识库文档
    const { data: allDocs, error: docsErr } = await supabase
      .from('documents')
      .select('id, title, content, category')
      .order('created_at', { ascending: false });

    if (docsErr) throw new Error(`获取知识库失败: ${docsErr.message}`);

    // 3. 基于关键词计算相关性并排序
    let relevantDocs = allDocs || [];
    if (keywords.length > 0 && relevantDocs.length > 0) {
      const scoredDocs = relevantDocs.map(doc => ({
        ...doc,
        relevance: calculateRelevance(doc, keywords)
      }));
      
      // 过滤掉相关性为0的文档，保留相关性 > 0 的
      const minRelevanceThreshold = 1;
      scoredDocs.sort((a, b) => b.relevance - a.relevance);
      relevantDocs = scoredDocs.filter(d => d.relevance >= minRelevanceThreshold);
    }

    // 4. 限制上下文中的文档数量（最多5篇，避免超出token限制）
    const topDocs = relevantDocs.slice(0, 5);
    
    // 构建上下文
    let context = '';
    if (topDocs.length > 0) {
      context = topDocs.map((doc: { id: number; title: string; content: string; category: string }) => 
        `[${doc.category || '通用'}] ${doc.title}\n${doc.content}`
      ).join('\n\n---\n\n');
    }

    // 获取激活的提示词模板
    const { data: promptData } = await supabase
      .from('prompt_templates')
      .select('content')
      .eq('is_active', true)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    // 构建系统提示（强化约束）
    let systemPrompt = '';
    const knowledgeContext = context || '（当前知识库中暂无相关内容）';
    
    if (promptData?.content) {
      // 替换提示词中的变量
      let promptContent = promptData.content
        .replace(/\{\{knowledge\}\}/g, knowledgeContext)
        .replace(/\{\{question\}\}/g, message);
      
      // 如果提示词中没有 {{knowledge}} 变量，自动追加知识库内容
      if (!promptData.content.includes('{{knowledge}}') && topDocs.length > 0) {
        promptContent += `\n\n【知识库内容】\n请严格基于以下知识库内容回答用户问题，如果知识库中没有相关信息，请明确告知用户。\n\n${knowledgeContext}`;
      }
      
      systemPrompt = promptContent;
    } else {
      // 使用强化版默认提示词
      systemPrompt = `【重要角色设定】
你是一个专业的培训行业智能助手，名叫"喵仟仟"。你的职责是基于给定的知识库内容，准确、专业地回答用户关于培训课程的问题。

【核心规则 - 必须遵守】
1. 🔴 回答必须严格基于以下"知识库内容"中的信息
2. 🔴 如果知识库中有相关信息，必须引用并总结对应内容回答
3. 🔴 如果知识库中没有相关内容，必须明确告知用户："抱歉，根据当前知识库，我没有找到相关信息，建议您咨询培训顾问或客服获取帮助。"
4. 🔴 严禁编造、臆测知识库中不存在的信息
5. 🔴 回答要专业、友好、有耐心

【知识库内容】
${knowledgeContext}

【回答格式建议】
- 先确认是否理解用户问题
- 如有相关知识，给出具体答案
- 如无相关知识，明确说明并提供替代建议
- 可以适当追问以获取更精准的回答`;
    }

    // 构建消息列表
    const messages = [
      { role: 'system' as const, content: systemPrompt },
      ...(historyData?.map((m: { role: string; content: string }) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content
      })) || [])
    ];

    // 调用 LLM
    const config = new Config();
    const client = new LLMClient(config, customHeaders);

    // 创建流式响应
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          let fullResponse = '';

          const llmStream = client.stream(messages, {
            model: 'doubao-seed-1-6-251015',
            temperature: 0.3, // 降低温度，使回答更确定性
          });

          for await (const chunk of llmStream) {
            if (chunk.content) {
              const text = chunk.content.toString();
              fullResponse += text;
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: text })}\n\n`));
            }
            // 记录 Token 使用（如果有）
            const chunkAny = chunk as unknown as Record<string, unknown>;
            if (chunkAny.usage) {
              const usage = chunkAny.usage as { input_tokens?: number; output_tokens?: number };
              // 异步记录，不阻塞响应
              fetch(`${process.env.COZE_PROJECT_DOMAIN_DEFAULT || 'http://localhost:5000'}/api/stats/usage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  input_tokens: usage.input_tokens || 0,
                  output_tokens: usage.output_tokens || 0,
                }),
              }).catch(() => {});
            }
          }

          // 保存 AI 响应
          if (fullResponse) {
            await supabase
              .from('messages')
              .insert({ conversation_id: conversationId, role: 'assistant', content: fullResponse });
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (error) {
          console.error('Stream error:', error);
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: '生成回答时出错' })}\n\n`));
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '服务器错误' },
      { status: 500 }
    );
  }
}
