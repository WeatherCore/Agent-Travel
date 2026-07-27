/**
 * Tools API
 * 已验证：匹配后端 /api/tools/list 实际返回格式
 */

import { fetchJSON } from './client'

export interface Tool {
  name: string
  description: string
  parameters: {
    type: string
    properties: Record<string, any>
    required: string[]
  }
}

export interface ToolTestResponse {
  ok: boolean
  tool_name: string
  result: any
  error: string | null
  duration_ms: number
}

export async function fetchToolsList(): Promise<Tool[]> {
  return fetchJSON<Tool[]>('/api/tools/list')
}

export async function fetchToolInfo(toolName: string): Promise<Tool> {
  return fetchJSON<Tool>(`/api/tools/${toolName}`)
}

export async function testTool(toolName: string, args: Record<string, any>): Promise<ToolTestResponse> {
  const response = await fetch(`/api/tools/${toolName}/test`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ args })
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message =
      data?.error ||
      data?.detail?.error ||
      data?.detail ||
      `HTTP ${response.status}: ${response.statusText}`
    throw new Error(String(message))
  }

  return data as ToolTestResponse
}
