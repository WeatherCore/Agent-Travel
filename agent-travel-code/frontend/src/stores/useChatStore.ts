/**
 * ChatView 状态管理
 * 使用 Zustand 管理聊天消息和生成状态
 */

import { create } from 'zustand'

export interface ToolCall {
  id: string
  tool_name: string
  tool_args: Record<string, any>
  result?: string
  status?: 'pending' | 'success' | 'error'
  duration_ms?: number
  error?: string
}

export interface ReActStep {
  type: 'Observe' | 'Think' | 'Act' | 'Verify'
  content: string
  round: number
  sequence: number
  toolCalls?: ToolCall[]
}

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  mode?: 'llm' | 'agent'
  thinkingSteps?: ReActStep[]
  timestamp: number
}

interface ChatStore {
  messages: Message[]
  isGenerating: boolean
  chatMode: 'llm' | 'agent'
  addMessage: (message: Message) => void
  updateMessage: (id: string, updates: Partial<Message>) => void
  setGenerating: (generating: boolean) => void
  setChatMode: (mode: 'llm' | 'agent') => void
  clearMessages: () => void
}

export const useChatStore = create<ChatStore>((set) => ({
  messages: [],
  isGenerating: false,
  chatMode: 'agent',
  addMessage: (message) => set((state) => ({
    messages: [...state.messages, message]
  })),
  updateMessage: (id, updates) => set((state) => ({
    messages: state.messages.map(msg =>
      msg.id === id ? { ...msg, ...updates } : msg
    )
  })),
  setGenerating: (generating) => set({ isGenerating: generating }),
  setChatMode: (mode) => set({ chatMode: mode }),
  clearMessages: () => set({ messages: [] })
}))
