/**
 * SSE 客户端
 * 支持自动重连、事件缓冲、错误处理
 */

import type { SSEEvent } from '@/types/events'

export interface SSEClientOptions {
  url: string
  method?: 'GET' | 'POST'
  headers?: Record<string, string>
  body?: string
  onEvent: (event: SSEEvent) => void
  onError?: (error: Error) => void
  onComplete?: () => void
  maxReconnectAttempts?: number
  reconnectDelay?: number
}

export class SSEClient {
  private options: SSEClientOptions
  private cancelled = false
  private reconnectAttempts = 0

  constructor(options: SSEClientOptions) {
    this.options = {
      method: 'POST',
      maxReconnectAttempts: 3,
      reconnectDelay: 1000,
      ...options
    }
  }

  async start(): Promise<void> {
    this.cancelled = false
    this.reconnectAttempts = 0

    while (!this.cancelled && this.reconnectAttempts <= (this.options.maxReconnectAttempts || 3)) {
      try {
        await this.connect()
        break // 成功完成，退出循环
      } catch (error) {
        this.reconnectAttempts++

        if (this.reconnectAttempts > (this.options.maxReconnectAttempts || 3)) {
          this.options.onError?.(new Error(`Max reconnect attempts reached: ${error}`))
          break
        }

        // 等待后重连
        await new Promise(resolve => setTimeout(resolve, this.options.reconnectDelay || 1000))
      }
    }
  }

  private async connect(): Promise<void> {
    const response = await fetch(this.options.url, {
      method: this.options.method,
      headers: {
        'Content-Type': 'application/json',
        ...this.options.headers
      },
      body: this.options.body
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    if (!response.body) {
      throw new Error('Response body is null')
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (!this.cancelled) {
      const { done, value } = await reader.read()

      if (done) {
        this.options.onComplete?.()
        break
      }

      buffer += decoder.decode(value, { stream: true })

      // 解析 SSE 事件
      const lines = buffer.split('\n')
      buffer = lines.pop() || '' // 保留最后一个不完整的行

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6) // 移除 "data: " 前缀

          try {
            const event = JSON.parse(data) as SSEEvent
            this.options.onEvent(event)
          } catch (error) {
            console.error('Failed to parse SSE event:', data, error)
          }
        }
      }
    }
  }

  cancel(): void {
    this.cancelled = true
  }
}
