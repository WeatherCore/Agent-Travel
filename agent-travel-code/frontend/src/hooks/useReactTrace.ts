/**
 * ReAct 追踪 Hook
 * 连接 /api/agent/run SSE 端点，处理 ReAct 步骤事件
 */

import { useReactStore, type ToolCall } from '@/stores/useReactStore'
import { SSEClient } from '@/services/sse/SSEClient'
import type { SSEEvent } from '@/types/events'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

export function useReactTrace() {
  const {
    addStep,
    updateStepToolCalls,
    setSimulationState,
    setStats,
    setError,
    reset
  } = useReactStore()

  const startTrace = async (message: string, maxRounds: number, model?: string) => {
    // 重置状态
    reset()
    setSimulationState('loading')

    // 用于跟踪当前 Act 步骤的工具调用
    let currentActSequence: number | null = null
    const pendingToolCalls: Map<string, ToolCall> = new Map()

    const client = new SSEClient({
      url: `${API_BASE_URL}/api/agent/run`,
      method: 'POST',
      body: JSON.stringify({
        message,
        max_rounds: maxRounds,
        model
      }),
      onEvent: (event: SSEEvent) => {
        // 处理 tool_call_start 事件（在 step 事件之前处理）
        if (event.type === 'tool_call_start') {
          const toolCall: ToolCall = {
            id: event.call_id,
            tool_name: event.tool_name,
            tool_args: event.tool_args,
            status: 'pending'
          }
          pendingToolCalls.set(event.call_id, toolCall)
        }

        // 处理 tool_call_result 事件（在 step 事件之前处理）
        if (event.type === 'tool_call_result') {
          const toolCall = pendingToolCalls.get(event.call_id)
          if (toolCall) {
            toolCall.result = event.result
            toolCall.status = event.status
            toolCall.duration_ms = event.duration_ms
            toolCall.error = event.error
          }
        }

        // 处理 step 事件
        if (event.type === 'step' && event.step_type && event.content) {
          // 如果是 Act 步骤，立即关联所有已完成的工具调用
          if (event.step_type === 'Act') {
            const completedToolCalls = Array.from(pendingToolCalls.values()).filter(
              tc => tc.status !== 'pending'
            )
            addStep({
              type: event.step_type,
              content: event.content,
              round: event.round || 0,
              sequence: event.sequence || 0,
              toolCalls: completedToolCalls
            })
            // 清理本轮的工具调用，为下一轮做准备
            pendingToolCalls.clear()
            currentActSequence = null
          } else {
            addStep({
              type: event.step_type,
              content: event.content,
              round: event.round || 0,
              sequence: event.sequence || 0,
              toolCalls: undefined
            })
          }
        }

        // 处理 done 事件
        if (event.type === 'done') {
          if (event.stats) {
            setStats(event.stats)
          }
          setSimulationState('done')
          pendingToolCalls.clear()
          currentActSequence = null
        }

        // 处理 error 事件
        if (event.type === 'error') {
          console.error('ReAct Error:', event.message)
          setError(event.message)
          pendingToolCalls.clear()  // 清理未完成的工具调用
          currentActSequence = null  // 重置序列号
        }
      },
      onError: (error) => {
        console.error('SSE Error:', error)
        setError(`连接错误: ${error.message}`)
      },
      onComplete: () => {
        const currentState = useReactStore.getState().simulationState
        if (currentState === 'loading') {
          setSimulationState('done')
        }
      }
    })

    await client.start()
  }

  return { startTrace }
}
