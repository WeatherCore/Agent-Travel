/**
 * 对比对话 Hook
 * 连接 /api/compare SSE 端点，处理 LLM 和 Agent 并行响应
 */

import { useChatStore } from '@/stores/useChatStore'
import { SSEClient } from '@/services/sse/SSEClient'
import type { SSEEvent } from '@/types/events'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

export function useCompare() {
  const { addMessage, updateMessage, setGenerating, chatMode } = useChatStore()

  const sendMessage = async (text: string) => {
    // 添加用户消息
    addMessage({
      id: Date.now().toString(),
      role: 'user',
      content: text
    })

    setGenerating(true)

    // 用于累积流式内容
    const contentBuffers: Record<string, string> = {
      llm: '',
      agent: ''
    }

    // 跟踪消息 ID
    const messageIds: Record<string, string> = {
      llm: '',
      agent: ''
    }

    // 跟踪完成状态
    const doneStatus: Record<string, boolean> = {
      llm: false,
      agent: false
    }

    const client = new SSEClient({
      url: `${API_BASE_URL}/api/compare`,
      method: 'POST',
      body: JSON.stringify({
        message: text,
        max_rounds: 3
      }),
      onEvent: (event: SSEEvent) => {
        const source = event.source

        // 处理 chunk 事件（LLM 流式输出）
        if (event.type === 'chunk' && event.content) {
          contentBuffers[source] += event.content

          // 首次 chunk：添加新消息
          if (!messageIds[source]) {
            const msgId = `${source}-${Date.now()}`
            messageIds[source] = msgId
            addMessage({
              id: msgId,
              role: 'assistant',
              content: contentBuffers[source],
              mode: source
            })
          } else {
            // 后续 chunk：更新现有消息
            updateMessage(messageIds[source], {
              content: contentBuffers[source]
            })
          }
        }

        // 处理 done 事件
        if (event.type === 'done') {
          doneStatus[source] = true

          // 如果该侧有内容但没有消息 ID（没有 chunk 事件），添加最终消息
          if (contentBuffers[source] && !messageIds[source]) {
            addMessage({
              id: `${source}-final`,
              role: 'assistant',
              content: contentBuffers[source],
              mode: source
            })
          }

          // 检查两边是否都完成
          if (doneStatus.llm && doneStatus.agent) {
            setGenerating(false)
          }
        }

        // 处理 error 事件
        if (event.type === 'error') {
          console.error(`${source} Error:`, event.message)
          doneStatus[source] = true

          // 检查是否都完成（包括错误）
          if (doneStatus.llm && doneStatus.agent) {
            setGenerating(false)
          }
        }
      },
      onError: (error) => {
        console.error('SSE Error:', error)
        setGenerating(false)
      },
      onComplete: () => {
        setGenerating(false)
      }
    })

    await client.start()
  }

  return { sendMessage }
}
