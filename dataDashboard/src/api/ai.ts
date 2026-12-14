import { getToken } from '@/utils/token'

export type AiScene = 'skill' | 'jd' | 'jdDesc' | 'chat' | 'jobSearch'

/** 多轮对话消息：role 只允许 user / assistant，system 由服务端拼装 */
export interface AiMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface StreamMatchOptions {
  /** 要分析的岗位 ID */
  jobId: number
  /** true 时忽略服务端缓存的报告，重新生成 */
  force?: boolean
  signal?: AbortSignal
  /** 首帧元信息：是否命中缓存；命中时带上次的分数 */
  onMeta?: (meta: { cached: boolean, score?: number }) => void
  /** 每收到一次文本增量，调用该回调 */
  onDelta: (delta: string) => void
}

/**
 * 岗位匹配度分析：服务端自动取岗位信息 + 当前用户的求职意向交给 AI 打分。
 * 事件格式与 /ai/chat 不同：首帧 { cached, score? }，随后 { content }，结束 [DONE]，出错 { error }
 */
export async function streamMatch({
  jobId,
  force,
  signal,
  onMeta,
  onDelta,
}: StreamMatchOptions): Promise<void> {
  const token = getToken()
  const response = await fetch('/api/ai/match', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    signal,
    body: JSON.stringify({ jobId, force }),
  })

  if (!response.ok || !response.body) {
    const detail = (await response.json().catch(() => null))
    throw new Error(detail?.message || detail?.error || 'AI 分析失败')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) {
      break
    }
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (!line.startsWith('data:')) {
        continue
      }
      const payload = line.slice(5).trim()
      if (payload === '[DONE]') {
        return
      }

      let event: { content?: string, error?: string, cached?: boolean, score?: number }
      try {
        event = JSON.parse(payload)
      } catch {
        continue
      }
      if (event.error) {
        throw new Error(event.error)
      }
      if (event.cached !== undefined) {
        onMeta?.({ cached: event.cached, score: event.score })
      }
      if (event.content) {
        onDelta(event.content)
      }
    }
  }
}

export interface StreamAIOptions {
  scene: AiScene
  // 待分析正文内容（单轮场景使用）
  input?: string
  // 多轮对话消息（chat / jobSearch，与 input 二选一）
  messages?: AiMessage[]
  // 附加信息：岗位详情等
  context?: string
  // 继续已有的会话时传入；不传则由后端新建并发回
  conversationId?: string
  // 后端在首帧回传会话 ID，用于后续轮次续接同一会话
  onConversationId?: (conversationId: string) => void
  signal?: AbortSignal
  // 每收到一次文本增量，调用该回调
  onDelta: (delta: string) => void
}

/** 保留最近的连续历史，给本轮提问及后端的字符预算留足空间。 */
function messagesForRequest(messages: AiMessage[]): AiMessage[] {
  const maxMessages = 30
  const maxMessageLength = 8_000
  const maxTotalLength = 30_000
  const latest = messages.at(-1)
  if (latest && latest.content.trim().length > maxMessageLength) {
    throw new Error('单次提问不能超过 8000 字')
  }

  const recent: AiMessage[] = []
  let remaining = maxTotalLength
  for (let i = messages.length - 1; i >= 0 && recent.length < maxMessages; i--) {
    const message = messages[i]!
    const content = message.content.trim().slice(0, maxMessageLength)
    if (!content || content.length > remaining) break
    recent.push({ role: message.role, content })
    remaining -= content.length
  }
  return recent.reverse()
}

/** 流式调用 AI 接口。单轮传 input，多轮传最近的 messages。 */
export async function streamAI({
  scene,
  input,
  messages,
  context,
  conversationId,
  onConversationId,
  signal,
  onDelta,
}: StreamAIOptions): Promise<void> {
  // 后端 /api/ai/chat 需要登录态，未带 token 会直接 401
  const token = getToken()
  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    signal,
    body: JSON.stringify({
      scene,
      input,
      messages: messages ? messagesForRequest(messages) : undefined,
      context,
      conversationId,
    }),
  })

  if (!response.ok || !response.body) {
    const detail = (await response.json().catch(() => null))
    throw new Error(detail?.message || detail?.error || 'AI 分析失败')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) {
      break
    }
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (!line.startsWith('data:')) {
        continue
      }
      // {"choices":[{"delta":{"content":"你"}}]} -> payload(把最前面的的 data: 去掉了)
      const payload = line.slice(5).trim()
      if (payload === '[DONE]') {
        return
      }

      let event: { content?: string; error?: string; conversationId?: string }
      try {
        event = JSON.parse(payload)
      } catch {
        continue
      }
      if (event.error) {
        throw new Error(event.error)
      }
      if (event.conversationId) {
        onConversationId?.(event.conversationId)
      }
      if (event.content) {
        onDelta(event.content)
      }
    }
  }
}
