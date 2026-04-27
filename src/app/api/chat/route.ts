import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import { randomUUID } from 'crypto';

export const runtime = 'nodejs';
export const maxDuration = 60;

// 提取关键词（改进版，支持中文词语提取）
function extractKeywords(text: string): string[] {
  // 移除标点符号
  let cleanText = text.replace(/[，。！？、：；""''【】《》（）?!.,:;"']/g, ' ');
  
  // 常见的停用词
  const stopWords = ['这个', '那个', '什么', '怎么', '如何', '请问', '能不能', '可以', '有没有', '是不是', '为什么', '哪里', '哪些', '一个', '一下', '一些', '我想', '我想参加', '参加', '一个', '培训', '课程', '学习', '帮忙', '推荐', '介绍', '告诉', '需要', '要求', '帮忙'];
  
  // 中文分词（简单版，按2-4字词提取）
  const results: string[] = [];
  
  // 提取2-4字的中文词语
  for (let i = 0; i < cleanText.length; i++) {
    for (let len = 2; len <= 4 && i + len <= cleanText.length; len++) {
      const word = cleanText.slice(i, i + len);
      // 跳过包含空格的词
      if (!word.includes(' ') && !stopWords.includes(word)) {
        results.push(word);
      }
    }
  }
  
  // 按长度降序排序（优先匹配长词）
  results.sort((a, b) => b.length - a.length);
  
  // 去重并限制数量
  const unique: string[] = [];
  for (const word of results) {
    if (!unique.includes(word) && word.length >= 2) {
      unique.push(word);
      if (unique.length >= 15) break;
    }
  }
  
  return unique;
}

// 计算相关性分数（改进版，支持中文匹配）
function calculateRelevance(doc: { title: string; content: string }, keywords: string[]): number {
  let score = 0;
  const titleLower = doc.title.toLowerCase();
  const contentLower = doc.content.toLowerCase();
  const fullText = titleLower + ' ' + contentLower;
  
  for (const keyword of keywords) {
    const lowerKeyword = keyword.toLowerCase();
    // 标题中匹配权重更高
    if (titleLower.includes(lowerKeyword)) {
      score += 10;
    }
    // 内容中匹配
    if (contentLower.includes(lowerKeyword)) {
      // 统计在内容中出现的次数
      const regex = new RegExp(lowerKeyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      const matches = fullText.match(regex);
      if (matches) {
        score += matches.length * 2;
      }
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
    console.log('[Chat] 提取的关键词:', keywords);
    
    // 2. 获取所有知识库文档
    const { data: allDocs, error: docsErr } = await supabase
      .from('documents')
      .select('id, title, content, category')
      .order('created_at', { ascending: false });

    if (docsErr) throw new Error(`获取知识库失败: ${docsErr.message}`);
    console.log('[Chat] 知识库文档数量:', allDocs?.length || 0);

    // 3. 获取所有课程数据
    const { data: allCourses, error: coursesErr } = await supabase
      .from('courses')
      .select('id, course_name, course_description, region, start_date, end_date, days, price, price_unit, instructor, course_url')
      .order('start_date', { ascending: false });

    if (coursesErr) {
      console.log('[Chat] 课程表查询失败（可能表不存在）:', coursesErr.message);
    } else {
      console.log('[Chat] 课程数量:', allCourses?.length || 0);
    }

    // 4. 构建课程上下文（始终包含所有课程）
    let coursesContext = '';
    if (allCourses && allCourses.length > 0) {
      coursesContext = allCourses.map((course: any) => {
        return `【课程名称】${course.course_name}
【课程描述】${course.course_description || '暂无描述'}
【培训地区】${course.region || '待定'}
【开课时间】${course.start_date || '待定'} ~ ${course.end_date || course.start_date || '待定'}
【课程天数】${course.days ? course.days + '天' : '待定'}
【课程费用】${course.price ? course.price + (course.price_unit || '元') : '待定'}
【讲师】${course.instructor || '待定'}
【课程链接】${course.course_url ? `【点击查看】（${course.course_url}）` : '暂无'}`;
      }).join('\n\n----------\n\n');
    }

    // 5. 基于关键词计算文档相关性并排序
    let relevantDocs = allDocs || [];
    if (keywords.length > 0 && relevantDocs.length > 0) {
      const scoredDocs: Array<{ id: any; title: any; content: any; category: any; relevance: number }> = relevantDocs.map(doc => ({
        ...doc,
        relevance: calculateRelevance(doc, keywords)
      }));
      
      // 按相关性排序
      scoredDocs.sort((a, b) => b.relevance - a.relevance);
      
      // 如果有高相关性文档，取前3个
      const minRelevanceThreshold = 1;
      const highRelevanceDocs = scoredDocs.filter(d => d.relevance >= minRelevanceThreshold);
      
      if (highRelevanceDocs.length > 0) {
        relevantDocs = highRelevanceDocs.slice(0, 3);
      } else {
        // 如果没有高相关性文档，返回相关性最高的文档（即使分数较低）
        relevantDocs = scoredDocs.slice(0, 2);
      }
      
      console.log('[Chat] 检索到的相关文档:', relevantDocs.length);
      relevantDocs.forEach((doc, i) => {
        console.log(`[Chat] 文档${i+1}: ${doc.title}, 相关性: ${(doc as any).relevance}`);
      });
    } else if (relevantDocs.length > 0) {
      // 如果没有关键词匹配，仍然返回最近的文档作为参考
      relevantDocs = relevantDocs.slice(0, 2);
      console.log('[Chat] 无关键词匹配，返回最近文档:', relevantDocs.length);
    }

    // 6. 限制上下文中的文档数量（最多3篇，避免超出token限制）
    const topDocs = relevantDocs.slice(0, 3);
    
    // 构建文档上下文
    let context = '';
    if (topDocs.length > 0) {
      context = topDocs.map((doc: { id: number; title: string; content: string; category: string }) => 
        `[${doc.category || '通用'}] ${doc.title}\n${doc.content}`
      ).join('\n\n---\n\n');
      console.log('[Chat] 上下文长度:', context.length);
    } else {
      console.log('[Chat] 未检索到相关文档');
    }

    // 构建系统提示（强化约束）
    // 知识库上下文（始终传递，即使为空）
    const knowledgeContext = topDocs.length > 0 ? context : '【无相关内容】根据培训知识库，当前没有找到与用户问题直接相关的内容。';
    
    // 获取激活的提示词模板
    const { data: promptData } = await supabase
      .from('prompt_templates')
      .select('content')
      .eq('is_active', true)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    
    let systemPrompt = '';
    
    if (promptData?.content) {
      // 使用自定义提示词模板
      let promptContent = promptData.content
        .replace(/\{\{knowledge\}\}/g, knowledgeContext)
        .replace(/\{\{question\}\}/g, message);
      
      // 如果提示词中没有 {{knowledge}} 变量，在末尾追加
      if (!promptData.content.includes('{{knowledge}}')) {
        promptContent += `\n\n【必须遵守的知识库约束】\n${knowledgeContext}`;
      }
      
      // 追加强制约束
      promptContent += `\n\n【强制规则】
1. 你必须严格按照上方"知识库内容"或刚提供的文档信息回答问题
2. 绝对不能编造、推测或添加知识库中没有的信息
3. 如果知识库中无相关信息，必须明确回复："抱歉，知识库中暂无此问题的解答，建议您联系客服获取帮助。"
4. 所有回答必须以知识库内容为依据
5. ⚠️ 绝对不要使用 Markdown 标题格式（如 ###、##、#），直接使用普通文本或有序列表（如 1. 2. 3.）`;
      
      systemPrompt = promptContent;
    } else {
      // 使用强化版默认提示词
      systemPrompt = `你是一个专业的培训行业智能助手"喵仟仟"。你的核心职责是准确回答用户的培训相关问题。

【严格的知识库约束 - 必须遵守】
${knowledgeContext}

【课程数据 - 必须基于此回答】
${coursesContext || '【暂无课程数据】'}

【回答规则】
1. 🔴 严格基于上方"课程数据"和"知识库内容"回答，不要添加任何库外信息
2. 🔴 关于课程的问题，必须从"课程数据"中查找，禁止编造课程名称、时间、费用等信息
3. 🔴 如果知识库和课程数据中都没有相关信息，必须明确告知用户
4. 🔴 严禁胡编乱造、凭空臆测
5. 🔴 回答要专业、准确、有条理

【回答格式】
- 确认理解用户问题
- 基于知识库和课程数据给出具体答案
- 如无相关信息，直接说明
- ⚠️ 重要：绝对不要使用 Markdown 标题格式（如 ###、##、#），也不要使用任何标题符号
- ⚠️ 直接使用普通文本或有序列表（如 1. 2. 3.）`;
    }
    
    console.log('[Chat] 系统提示词长度:', systemPrompt.length);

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
    console.log('[Chat] LLM Config created');
    const client = new LLMClient(config, customHeaders);
    console.log('[Chat] LLM Client created');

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
          const errorMessage = error instanceof Error ? error.message : '未知错误';
          console.error('Stream error details:', errorMessage);
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: `生成回答时出错: ${errorMessage}` })}\n\n`));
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
