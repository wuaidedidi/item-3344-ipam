import { useState, useEffect } from 'react'
import { api, showSuccess, showError } from '../api'
import { useAuthStore } from '../store/auth'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import { Plus, Pencil, Trash2, Users as UsersIcon, Search, Shield, Key, UsersRound } from 'lucide-react'

export default function UsersPage() {
  const [users, setUsers] = useState([])
  const [groups, setGroups] = useState([])
  const [userGroups, setUserGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [permModalOpen, setPermModalOpen] = useState(false)
  const [ugModalOpen, setUgModalOpen] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [searchText, setSearchText] = useState('')
  const [currentUser, setCurrentUser] = useState(null)
  const [permList, setPermList] = useState([])
  const [selectedUGs, setSelectedUGs] = useState([])
  const { user: currentAuthUser } = useAuthStore()

  const [form, setForm] = useState({ username: '', password: '', display_name: '', email: '', phone: '', is_admin: false })

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    try {
      const [uRes, gRes, ugRes] = await Promise.all([api.get('/users'), api.get('/groups'), api.get('/user-groups')])
      setUsers(uRes.data || [])
      setGroups(gRes.data || [])
      setUserGroups(ugRes.data || [])
    } catch { /* handled */ } finally { setLoading(false) }
  }

  const openCreate = () => {
    setEditItem(null)
    setForm({ username: '', password: '', display_name: '', email: '', phone: '', is_admin: false })
    setModalOpen(true)
  }

  const openEdit = (item) => {
    setEditItem(item)
    setForm({ username: item.username, password: '', display_name: item.display_name || '', email: item.email || '', phone: item.phone || '', is_admin: item.is_admin, status: item.status })
    setModalOpen(true)
  }

  const openPermissions = async (u) => {
    setCurrentUser(u)
    try {
      const res = await api.get(`/users/${u.id}/permissions`)
      const perms = res.data || []
      const list = groups.map(g => {
        const existing = perms.find(p => p.group_id === g.id)
        return { group_id: g.id, group_name: g.name, permission: existing?.permission || '' }
      })
      setPermList(list)
    } catch { setPermList(groups.map(g => ({ group_id: g.id, group_name: g.name, permission: '' }))) }
    setPermModalOpen(true)
  }

  const openUserGroups = async (u) => {
    setCurrentUser(u)
    try {
      const res = await api.get(`/users/${u.id}/user-groups`)
      setSelectedUGs((res.data || []).map(ug => ug.user_group_id))
    } catch { setSelectedUGs([]) }
    setUgModalOpen(true)
  }

  const handleSubmit = async () => {
    if (editItem) {
      if (form.email && !/^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(form.email)) {
        window.dispatchEvent(new CustomEvent('app-toast', { detail: { type: 'error', message: '邮箱格式不正确' } }))
        return
      }
      if (form.phone && !/^1[3-9]\d{9}$/.test(form.phone)) {
        window.dispatchEvent(new CustomEvent('app-toast', { detail: { type: 'error', message: '手机号格式不正确' } }))
        return
      }
      try {
        const payload = { display_name: form.display_name, email: form.email, phone: form.phone, is_admin: form.is_admin, status: form.status }
        await api.put(`/users/${editItem.id}`, payload)
        showSuccess('用户更新成功')
        setModalOpen(false)
        loadData()
      } catch { /* handled */ }
    } else {
      if (!form.username.trim()) { showError('请输入用户名'); return }
      if (!form.password) { showError('请输入密码'); return }
      if (form.password.length < 6) { showError('密码至少6位'); return }
      if (form.email && !/^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(form.email)) {
        window.dispatchEvent(new CustomEvent('app-toast', { detail: { type: 'error', message: '邮箱格式不正确' } }))
        return
      }
      if (form.phone && !/^1[3-9]\d{9}$/.test(form.phone)) {
        window.dispatchEvent(new CustomEvent('app-toast', { detail: { type: 'error', message: '手机号格式不正确' } }))
        return
      }
      try {
        await api.post('/users', form)
        showSuccess('用户创建成功')
        setModalOpen(false)
        loadData()
      } catch { /* handled */ }
    }
  }

  const handlePermSave = async () => {
    try {
      const perms = permList.filter(p => p.permission).map(p => ({ group_id: p.group_id, permission: p.permission }))
      await api.put(`/users/${currentUser.id}/permissions`, { permissions: perms })
      showSuccess('权限更新成功')
      setPermModalOpen(false)
    } catch { /* handled */ }
  }

  const handleUGSave = async () => {
    try {
      await api.put(`/users/${currentUser.id}/user-groups`, { user_group_ids: selectedUGs })
      showSuccess('用户组分配更新成功')
      setUgModalOpen(false)
    } catch { /* handled */ }
  }

  const handleDelete = async (item) => {
    try {
      await api.delete(`/users/${item.id}`)
      showSuccess('用户已删除')
      loadData()
    } catch { /* handled */ }
  }

  const filtered = users.filter(u => {
    if (!searchText) return true
    const q = searchText.toLowerCase()
    return u.username.toLowerCase().includes(q) || (u.display_name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)
  })

  const isSelf = (u) => u.id === currentAuthUser?.id

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="搜索用户..." value={searchText} onChange={(e) => setSearchText(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm shrink-0">
          <Plus className="w-4 h-4" /> 创建用户
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50/80">
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">用户名</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">显示名</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">邮箱</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">手机号</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">角色</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr><td colSpan="7" className="px-5 py-12 text-center text-sm text-gray-400">
                  <UsersIcon className="w-10 h-10 mx-auto mb-2 text-gray-300" />暂无用户
                </td></tr>
              ) : filtered.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-5 py-3 text-sm font-medium text-gray-800">{u.username}</td>
                  <td className="px-5 py-3 text-sm text-gray-700">{u.display_name || '-'}</td>
                  <td className="px-5 py-3 text-sm text-gray-600">{u.email || '-'}</td>
                  <td className="px-5 py-3 text-sm text-gray-600">{u.phone || '-'}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.is_admin ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
                      {u.is_admin ? '管理员' : '普通用户'}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.status === 1 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
                      {u.status === 1 ? '正常' : '禁用'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openPermissions(u)} className="p-1.5 rounded-lg text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 transition-all" title="分配权限">
                        <Key className="w-4 h-4" />
                      </button>
                      <button onClick={() => openUserGroups(u)} className="p-1.5 rounded-lg text-gray-400 hover:text-cyan-600 hover:bg-cyan-50 transition-all" title="分配用户组">
                        <UsersRound className="w-4 h-4" />
                      </button>
                      <button onClick={() => openEdit(u)} className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-all" title="编辑">
                        <Pencil className="w-4 h-4" />
                      </button>
                      {!isSelf(u) && (
                        <button onClick={() => setDeleteConfirm(u)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all" title="删除">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit user modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editItem ? '编辑用户' : '创建用户'}>
        <div className="space-y-4">
          {!editItem && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">用户名 *</label>
                <input type="text" value={form.username} onChange={(e) => setForm({...form, username: e.target.value})}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" placeholder="至少3位" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">密码 *</label>
                <input type="password" value={form.password} onChange={(e) => setForm({...form, password: e.target.value})}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" placeholder="至少6位" autoComplete="new-password" />
              </div>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">显示名称</label>
            <input type="text" value={form.display_name} onChange={(e) => setForm({...form, display_name: e.target.value})}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" placeholder="可选" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">邮箱</label>
              <input type="text" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" placeholder="可选" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">手机号</label>
              <input type="text" value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" placeholder="可选" />
            </div>
          </div>
          {editItem && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">角色</label>
                {isSelf(editItem) ? (
                  <div className="px-3 py-2 rounded-lg bg-gray-100 text-sm text-gray-500">管理员（不可修改）</div>
                ) : (
                  <select value={form.is_admin ? 'admin' : 'user'} onChange={(e) => setForm({...form, is_admin: e.target.value === 'admin'})}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 custom-select bg-white">
                    <option value="user">普通用户</option>
                    <option value="admin">管理员</option>
                  </select>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">状态</label>
                {isSelf(editItem) ? (
                  <div className="px-3 py-2 rounded-lg bg-gray-100 text-sm text-gray-500">正常（不可修改）</div>
                ) : (
                  <select value={form.status} onChange={(e) => setForm({...form, status: Number(e.target.value)})}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 custom-select bg-white">
                    <option value={1}>正常</option>
                    <option value={0}>禁用</option>
                  </select>
                )}
              </div>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">取消</button>
            <button onClick={handleSubmit} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors">{editItem ? '保存' : '创建'}</button>
          </div>
        </div>
      </Modal>

      {/* Permissions modal */}
      <Modal open={permModalOpen} onClose={() => setPermModalOpen(false)} title={`分配权限 - ${currentUser?.display_name || currentUser?.username}`} width="max-w-xl">
        <div className="space-y-3">
          <p className="text-sm text-gray-500">为用户直接分配对各分组的访问权限：</p>
          <div className="max-h-96 overflow-y-auto space-y-2">
            {permList.map((p, i) => (
              <div key={p.group_id} className="flex items-center justify-between px-4 py-3 rounded-lg border border-gray-200 bg-white">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-gray-400" />
                  <span className="text-sm font-medium text-gray-700">{p.group_name}</span>
                </div>
                <select
                  value={p.permission}
                  onChange={(e) => {
                    const newList = [...permList]
                    newList[i] = { ...newList[i], permission: e.target.value }
                    setPermList(newList)
                  }}
                  className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 custom-select bg-white"
                >
                  <option value="">无权限</option>
                  <option value="read">只读</option>
                  <option value="write">可写</option>
                </select>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setPermModalOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">取消</button>
            <button onClick={handlePermSave} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors">保存权限</button>
          </div>
        </div>
      </Modal>

      {/* User groups modal */}
      <Modal open={ugModalOpen} onClose={() => setUgModalOpen(false)} title={`分配用户组 - ${currentUser?.display_name || currentUser?.username}`}>
        <div className="space-y-3">
          <p className="text-sm text-gray-500">选择用户所属的用户组（可多选，用户将继承用户组的所有权限）：</p>
          <div className="max-h-80 overflow-y-auto space-y-2">
            {userGroups.map(ug => (
              <label key={ug.id} className={`flex items-center gap-3 px-4 py-3 rounded-lg border cursor-pointer transition-all ${selectedUGs.includes(ug.id) ? 'bg-blue-50 border-blue-300' : 'bg-white border-gray-200 hover:bg-gray-50'}`}>
                <input type="checkbox" checked={selectedUGs.includes(ug.id)} onChange={() => setSelectedUGs(prev => prev.includes(ug.id) ? prev.filter(id => id !== ug.id) : [...prev, ug.id])}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500" />
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-800">{ug.name}</div>
                  <div className="text-xs text-gray-500">{ug.description || '无描述'}</div>
                </div>
              </label>
            ))}
            {userGroups.length === 0 && <p className="text-sm text-gray-400 text-center py-4">暂无用户组</p>}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setUgModalOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">取消</button>
            <button onClick={handleUGSave} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors">保存分配</button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} onConfirm={() => handleDelete(deleteConfirm)}
        title="删除用户" message={`确定要删除用户「${deleteConfirm?.username}」吗？该用户的所有权限和用户组关联也将被移除。`}
        confirmText="删除" danger />
    </div>
  )
}
