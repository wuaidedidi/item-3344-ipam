import axios from 'axios'
import { useAuthStore } from '../store/auth'

const API_BASE = '/api'

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

const recentMessages = new Set()

function showError(message) {
  if (!message || recentMessages.has(message)) return
  recentMessages.add(message)
  setTimeout(() => recentMessages.delete(message), 2000)
  window.dispatchEvent(new CustomEvent('app-toast', { detail: { type: 'error', message } }))
}

function showSuccess(message) {
  if (!message) return
  window.dispatchEvent(new CustomEvent('app-toast', { detail: { type: 'success', message } }))
}

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => {
    const res = response.data
    if (res.code && res.code !== 200) {
      showError(res.message || '操作失败')
      const error = new Error(res.message)
      error._isBusinessError = true
      return Promise.reject(error)
    }
    return res
  },
  (error) => {
    if (error._isBusinessError) {
      return Promise.reject(error)
    }

    if (error.response) {
      const status = error.response.status
      if (status === 401) {
        showError('登录已过期，请重新登录')
        useAuthStore.getState().logout()
        window.location.hash = '#/login'
      } else if (status === 403) {
        showError('没有操作权限')
      } else if (status >= 500) {
        showError('服务器错误，请稍后重试')
      } else {
        const msg = error.response.data?.message || '请求失败'
        showError(msg)
      }
    } else if (error.request) {
      showError('网络连接失败，请检查网络')
    }
    return Promise.reject(error)
  }
)

export { api, showSuccess, showError }
