import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import { randomUUID } from 'crypto';

export const runtime = 'nodejs';
export const maxDuration = 60;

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

    // 获取知识库内容
    const { data: docsData, error: docsErr } = await supabase
      .from('documents')
      .select('title, content')
      .order('created_at', { ascending: false })
      .limit(5);

    if (docsErr) throw new Error(`获取知识库失败: ${docsErr.message}`);

    // 获取激活的提示词模板
    const { data: promptData } = await supabase
      .from('prompt_templates')
      .select('content')
      .eq('is_active', true)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    // 构建上下文
    let context = '';
    if (docsData && docsData.length > 0) {
      context = `\n\n以下是相关的培训行业知识库内容：\n${docsData.map((doc: { title: string; content: string }) => `[${doc.title}]\n${doc.content}`).join('\n\n')}`;
    }

    // 构建系统提示（优先使用数据库中的模板）
    let systemPrompt = '';
    if (promptData?.content) {
      // 替换提示词中的变量
      systemPrompt = promptData.content.replace(/\{\{knowledge\}\}/g, context || '（暂无相关知识库内容）');
    } else {
      // 使用默认提示词
      systemPrompt = `你是一个专业的培训行业客服助手。请根据提供的知识库内容，准确、专业地回答用户的问题。
    
回答要求：
1. 如果知识库中有相关信息，请基于知识库内容回答
2. 如果知识库中没有相关信息，请诚实告知用户，并建议他们咨询相关专业人士
3. 回答要专业、友好、有耐心
4. 如果需要更多细节，可以请用户补充说明
${context}`;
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
            temperature: 0.7,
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

          controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
          controller.close();
        } catch (error) {
          controller.error(error);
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
      { error: error instanceof Error ? error.message : '服务器内部错误' },
      { status: 500 }
    );
  }
}
