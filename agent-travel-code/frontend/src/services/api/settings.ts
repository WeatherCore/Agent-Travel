/**
 * Settings API
 * 已验证：匹配后端实际字段名（openai_api_key, openai_base_url, model_name）
 */

import { fetchJSON } from './client'

export interface Settings {
  openai_api_key: string
  openai_base_url: string
  model_name: string
  max_rounds: number
}

export interface SettingsUpdate {
  openai_api_key?: string
  openai_base_url?: string
  model_name?: string
}

export async function fetchSettings(): Promise<Settings> {
  return fetchJSON<Settings>('/api/settings')
}

export async function updateSettings(update: SettingsUpdate): Promise<{ message: string }> {
  return fetchJSON<{ message: string }>('/api/settings', {
    method: 'POST',
    body: JSON.stringify(update)
  })
}
