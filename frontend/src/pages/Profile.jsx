import { useState, useEffect } from 'react'
import { api, showSuccess } from '../api'
import { useAuthStore } from '../store/auth'
import { User, Mail, Phone, Lock, Save } from 'lucide-react'

export default function Profile() {
  const { user, updateUser } = useAuthStore()
  const [profileForm, setProfileForm] = useState({ display_name: '', email: '', phone: '' })
  const [passwordForm, setPasswordForm] = useState({ old_password: '', new_password: '', confirm_password: '' })
  const [saving, setSaving] = useState(false)
  const [changingPass, setChangingPass] = useState(false)

  useEffect(() => {
    if (user) {
      setProfileForm({ display_name: user.display_name || '', email: user.email || '', phone: user.phone || '' })
    }
  }, [user])

  const handleProfileSave = async () => {
    if (profileForm.email && !/^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(profileForm.email)) {
      window.dispatchEvent(new CustomEvent('app-toast', { detail: { type: 'error', message: '邮箱格式不正确' } }))
      return
    }
    if (profileForm.phone && !/^1[3-9]\d{9}$/.test(profileForm.phone)) {
      window.dispatchEvent(new CustomEvent('app-toast', { detail: { type: 'error', message: '手机号格式不正确' } }))
      return
    }
    setSaving(true)
    try {
      const res = await api.put('/auth/profile', profileForm)
      updateUser(res.data)
      showSuccess('个人信息更新成功')
    } catch { /* handled */ } finally { setSaving(false) }
  }

  const handlePasswordChange = async () => {
    if (!passwordForm.old_password || !passwordForm.new_password) {
      window.dispatchEvent(new CustomEvent('app-toast', { detail: { type: 'error', message: '请填写旧密码和新密码' } }))
      return
    }
    if (passwordForm.new_password.length < 6) {
      window.dispatchEvent(new CustomEvent('app-toast', { detail: { type: 'error', message: '新密码至少6位' } }))
      return
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      window.dispatchEvent(new CustomEvent('app-toast', { detail: { type: 'error', message: '两次输入的新密码不一致' } }))
      return
    }
    setChangingPass(true)
    try {
      await api.put('/auth/password', { old_password: passwordForm.old_password, new_password: passwordForm.new_password })
      showSuccess('密码修改成功')
      setPasswordForm({ old_password: '', new_password: '', confirm_password: '' })
    } catch { /* handled */ } finally { setChangingPass(false) }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Profile info card */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="text-base font-semibold text-gray-800 flex items-center gap-2">
            <User className="w-5 h-5 text-gray-400" /> 个人信息
          </h3>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-4 pb-4 border-b border-gray-100">
            <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-md">
              {(user?.display_name || user?.username || 'U')[0].toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-800">{user?.display_name || user?.username}</h2>
              <p className="text-sm text-gray-500">@{user?.username} · {user?.is_admin ? '管理员' : '普通用户'}</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">用户名</label>
            <input type="text" value={user?.username || ''} disabled
              className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-500 bg-gray-50 cursor-not-allowed" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">显示名称</label>
            <input type="text" value={profileForm.display_name}
              onChange={(e) => setProfileForm({...profileForm, display_name: e.target.value})}
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              placeholder="您的显示名称" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-gray-400" /> 邮箱
              </label>
              <input type="text" value={profileForm.email}
                onChange={(e) => setProfileForm({...profileForm, email: e.target.value})}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                placeholder="可选" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-gray-400" /> 手机号
              </label>
              <input type="text" value={profileForm.phone}
                onChange={(e) => setProfileForm({...profileForm, phone: e.target.value})}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                placeholder="可选" />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button onClick={handleProfileSave} disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm">
              {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
              保存修改
            </button>
          </div>
        </div>
      </div>

      {/* Change password card */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="text-base font-semibold text-gray-800 flex items-center gap-2">
            <Lock className="w-5 h-5 text-gray-400" /> 修改密码
          </h3>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">当前密码</label>
            <input type="password" value={passwordForm.old_password}
              onChange={(e) => setPasswordForm({...passwordForm, old_password: e.target.value})}
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              placeholder="请输入当前密码" autoComplete="current-password" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">新密码</label>
              <input type="password" value={passwordForm.new_password}
                onChange={(e) => setPasswordForm({...passwordForm, new_password: e.target.value})}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                placeholder="至少6位" autoComplete="new-password" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">确认新密码</label>
              <input type="password" value={passwordForm.confirm_password}
                onChange={(e) => setPasswordForm({...passwordForm, confirm_password: e.target.value})}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                placeholder="再次输入新密码" autoComplete="new-password" />
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <button onClick={handlePasswordChange} disabled={changingPass}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm">
              {changingPass ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Lock className="w-4 h-4" />}
              修改密码
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
