import { create } from 'zustand'

export const useAuthStore = create((set) => ({
  token: localStorage.getItem('ipam_token') || null,
  user: JSON.parse(localStorage.getItem('ipam_user') || 'null'),

  setAuth: (token, user) => {
    localStorage.setItem('ipam_token', token)
    localStorage.setItem('ipam_user', JSON.stringify(user))
    set({ token, user })
  },

  updateUser: (user) => {
    localStorage.setItem('ipam_user', JSON.stringify(user))
    set({ user })
  },

  logout: () => {
    localStorage.removeItem('ipam_token')
    localStorage.removeItem('ipam_user')
    set({ token: null, user: null })
  },

  isAdmin: () => {
    const state = useAuthStore.getState()
    return state.user?.is_admin === true
  },
}))
