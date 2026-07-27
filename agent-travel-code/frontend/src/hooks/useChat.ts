/**
 * 统一对话 Hook
 * 支持 LLM 和 Agent 两种模式，处理对话历史和思考过程
 */

import { useChatStore, type ReActStep, type ToolCall } from '@/stores/useChatStore'
import { SSEClient } from '@/services/sse/SSEClient'
import type { SSEEvent } from '@/types/events'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

export function useChat() {
  const { messages, addMessage, updateMessage, setGenerating, chatMode } = useChatStore()
  let currentClient: SSEClient | null = null

  const sendMessage = async (text: string) => {
    // 添加用户消息
    const userMessage = {
      id: `user-${Date.now()}`,
      role: 'user' as const,
      content: text,
      timestamp: Date.now()
    }
    addMessage(userMessage)

    setGenerating(true)

    // 构建对话历史（只传递 role 和 content）
    const history = messages.map(msg => ({
      role: msg.role,
      content: msg.content
    }))

    // 用于累积内容和思考步骤
    let contentBuffer = ''
    let assistantMessageId = ''
    const thinkingSteps: ReActStep[] = []
    const pendingToolCalls: Map<string, ToolCall> = new Map()
    let currentActSequence: number | null = null
    let hasFinalResponse = false

    const client = new SSEClient({
      url: `${API_BASE_URL}/api/chat`,
      method: 'POST',
      body: JSON.stringify({
        message: text,
        mode: chatMode,
        history: history,
        max_rounds: 3
      }),
      onEvent: (event: SSEEvent) => {
        // LLM 模式：处理 chunk 事件
        if (event.type === 'chunk' && event.content) {
          contentBuffer += event.content

          // 首次 chunk：添加新消息
          if (!assistantMessageId) {
            assistantMessageId = `assistant-${Date.now()}`
            addMessage({
              id: assistantMessageId,
              role: 'assistant',
              content: contentBuffer,
              mode: chatMode,
              timestamp: Date.now()
            })
          } else {
            // 后续 chunk：更新现有消息
            updateMessage(assistantMessageId, {
              content: contentBuffer
            })
          }
        }

        // Agent 模式：处理 tool_call_start 事件
        if (event.type === 'tool_call_start') {
          const toolCall: ToolCall = {
            id: event.call_id,
            tool_name: event.tool_name,
            tool_args: event.tool_args,
            status: 'pending'
          }
          pendingToolCalls.set(event.call_id, toolCall)
        }

        // Agent 模式：处理 tool_call_result 事件
        if (event.type === 'tool_call_result') {
          const toolCall = pendingToolCalls.get(event.call_id)
          if (toolCall) {
            toolCall.result = event.result
            toolCall.status = event.status
            toolCall.duration_ms = event.duration_ms
            toolCall.error = event.error
          }
        }

        // Agent 模式：处理 step 事件
        if (event.type === 'step' && event.step_type && event.content) {
          // 如果是 Act 步骤，立即关联所有已完成的工具调用
          if (event.step_type === 'Act') {
            const completedToolCalls = Array.from(pendingToolCalls.values()).filter(
              tc => tc.status !== 'pending'
            )
            thinkingSteps.push({
              type: event.step_type,
              content: event.content,
              round: event.round || 0,
              sequence: event.sequence || 0,
              toolCalls: completedToolCalls
            })
            // 清理本轮的工具调用
            pendingToolCalls.clear()
            currentActSequence = null
          } else {
            thinkingSteps.push({
              type: event.step_type,
              content: event.content,
              round: event.round || 0,
              sequence: event.sequence || 0
            })
          }

          // 实时更新思考过程：首次创建或更新现有消息
          if (chatMode === 'agent') {
            if (!assistantMessageId) {
              // 首次 step：创建消息（内容为空，只显示思考过程）
              assistantMessageId = `assistant-${Date.now()}`
              addMessage({
                id: assistantMessageId,
                role: 'assistant',
                content: '正在思考中...',
                mode: 'agent',
                thinkingSteps: [...thinkingSteps],
                timestamp: Date.now()
              })
            } else {
              // 后续 step：更新思考步骤
              updateMessage(assistantMessageId, {
                thinkingSteps: [...thinkingSteps]
              })
            }
          }
        }

        // Agent 模式：处理 final_response 事件
        if (event.type === 'final_response' && event.content) {
          contentBuffer = event.content
          hasFinalResponse = true

          // 立即更新消息内容，显示"正在生成回复..."
          if (assistantMessageId) {
            updateMessage(assistantMessageId, {
              content: '✍️ 正在生成回复...'
            })
          }
        }

        // 处理 done 事件
        if (event.type === 'done') {
          // Agent 模式：更新最终回复内容
          if (chatMode === 'agent') {
            // P0-1 修复：如果没有收到 final_response，使用最后一个 Think 步骤作为降级
            if (!hasFinalResponse && !contentBuffer && thinkingSteps.length > 0) {
              const lastThinkStep = thinkingSteps.filter(s => s.type === 'Think').pop()
              if (lastThinkStep) {
                contentBuffer = lastThinkStep.content
              }
            }

            // 更新现有消息的最终回复内容
            if (assistantMessageId) {
              updateMessage(assistantMessageId, {
                content: contentBuffer || '已完成推理',
                thinkingSteps: [...thinkingSteps]
              })
            } else {
              // 降级：如果没有创建过消息，现在创建
              assistantMessageId = `assistant-${Date.now()}`
              addMessage({
                id: assistantMessageId,
                role: 'assistant',
                content: contentBuffer || '已完成推理',
                mode: 'agent',
                thinkingSteps: thinkingSteps,
                timestamp: Date.now()
              })
            }
          }
          // LLM 模式：只有在没有通过 chunk 添加消息时才添加
          else if (chatMode === 'llm' && !assistantMessageId) {
            assistantMessageId = `assistant-${Date.now()}`
            addMessage({
              id: assistantMessageId,
              role: 'assistant',
              content: contentBuffer || '无回复内容',
              mode: 'llm',
              timestamp: Date.now()
            })
          }

          setGenerating(false)
        }

        // 处理 error 事件
        if (event.type === 'error') {
          console.error('Chat Error:', event.message)

          // 添加错误消息
          if (!assistantMessageId) {
            addMessage({
              id: `assistant-error-${Date.now()}`,
              role: 'assistant',
              content: `❌ 错误：${event.message}`,
              mode: chatMode,
              timestamp: Date.now()
            })
          }

          setGenerating(false)
          pendingToolCalls.clear()
          currentActSequence = null
        }
      },
      onError: (error) => {
        console.error('SSE Error:', error)
        setGenerating(false)
      },
      onComplete: () => {
        const currentState = useChatStore.getState().isGenerating
        if (currentState) {
          setGenerating(false)
        }
      }
    })

    currentClient = client
    await client.start()
  }

  const cancelCurrentRequest = () => {
    if (currentClient) {
      currentClient.cancel()
      currentClient = null
      setGenerating(false)
    }
  }

  return { sendMessage, cancelCurrentRequest }
}
