import { useState, useEffect } from 'react'
import { api, showSuccess, showError } from '../api'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import { Plus, Pencil, Trash2, UsersRound, Search, Key, Users } from 'lucide-react'

export default function UserGroups() {
  const [userGroups, setUserGroups] = useState([])
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [permModalOpen, setPermModalOpen] = useState(false)
  const [membersModalOpen, setMembersModalOpen] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [searchText, setSearchText] = useState('')
  const [currentUG, setCurrentUG] = useState(null)
  const [permList, setPermList] = useState([])
  const [members, setMembers] = useState([])

  const [form, setForm] = useState({ name: '', description: '' })

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    try {
      const [ugRes, gRes] = await Promise.all([api.get('/user-groups'), api.get('/groups')])
      setUserGroups(ugRes.data || [])
      setGroups(gRes.data || [])
    } catch { /* handled */ } finally { setLoading(false) }
  }

  const openCreate = () => {
    setEditItem(null)
    setForm({ name: '', description: '' })
    setModalOpen(true)
  }

  const openEdit = (item) => {
    setEditItem(item)
    setForm({ name: item.name, description: item.description || '' })
    setModalOpen(true)
  }

  const openPermissions = async (ug) => {
    setCurrentUG(ug)
    try {
      const res = await api.get(`/user-groups/${ug.id}/permissions`)
      const perms = res.data || []
      const list = groups.map(g => {
        const existing = perms.find(p => p.group_id === g.id)
        return { group_id: g.id, group_name: g.name, permission: existing?.permission || '' }
      })
      setPermList(list)
    } catch { setPermList(groups.map(g => ({ group_id: g.id, group_name: g.name, permission: '' }))) }
    setPermModalOpen(true)
  }

  const openMembers = async (ug) => {
    setCurrentUG(ug)
    try {
      const res = await api.get(`/user-groups/${ug.id}/members`)
      setMembers(res.data || [])
    } catch { setMembers([]) }
    setMembersModalOpen(true)
  }

  const handleSubmit = async () => {
    if (!form.name.trim()) { showError('请输入用户组名称'); return }
    try {
      if (editItem) {
        await api.put(`/user-groups/${editItem.id}`, form)
        showSuccess('用户组更新成功')
      } else {
        await api.post('/user-groups', form)
        showSuccess('用户组创建成功')
      }
      setModalOpen(false)
      loadData()
    } catch { /* handled */ }
  }

  const handlePermSave = async () => {
    try {
      const perms = permList.filter(p => p.permission).map(p => ({ group_id: p.group_id, permission: p.permission }))
      await api.put(`/user-groups/${currentUG.id}/permissions`, { permissions: perms })
      showSuccess('权限更新成功')
      setPermModalOpen(false)
    } catch { /* handled */ }
  }

  const handleDelete = async (item) => {
    try {
      await api.delete(`/user-groups/${item.id}`)
      showSuccess('用户组已删除')
      loadData()
    } catch { /* handled */ }
  }

  const filtered = userGroups.filter(ug => {
    if (!searchText) return true
    const q = searchText.toLowerCase()
    return ug.name.toLowerCase().includes(q) || (ug.description || '').toLowerCase().includes(q)
  })

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="搜索用户组..." value={searchText} onChange={(e) => setSearchText(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm shrink-0">
          <Plus className="w-4 h-4" /> 新建用户组
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full flex flex-col items-center py-16 text-gray-400">
            <UsersRound className="w-12 h-12 mb-3 text-gray-300" />
            <p className="text-sm">暂无用户组</p>
          </div>
        ) : filtered.map((ug) => (
          <div key={ug.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-sm">
                  <UsersRound className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-800">{ug.name}</h3>
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{ug.description || '无描述'}</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 mt-4 pt-3 border-t border-gray-100">
              <button onClick={() => openPermissions(ug)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors">
                <Key className="w-3.5 h-3.5" /> 权限设置
              </button>
              <button onClick={() => openMembers(ug)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors">
                <Users className="w-3.5 h-3.5" /> 查看成员
              </button>
              <div className="flex-1" />
              <button onClick={() => openEdit(ug)} className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-all"><Pencil className="w-4 h-4" /></button>
              <button onClick={() => setDeleteConfirm(ug)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editItem ? '编辑用户组' : '新建用户组'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">用户组名称 *</label>
            <input type="text" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" placeholder="输入名称" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
            <textarea value={form.description} onChange={(e) => setForm({...form, description: e.target.value})}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none" rows={3} placeholder="可选" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">取消</button>
            <button onClick={handleSubmit} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors">{editItem ? '保存' : '创建'}</button>
          </div>
        </div>
      </Modal>

      <Modal open={permModalOpen} onClose={() => setPermModalOpen(false)} title={`权限设置 - ${currentUG?.name}`} width="max-w-xl">
        <div className="space-y-3">
          <p className="text-sm text-gray-500">为用户组设置对各分组的访问权限（组内所有成员将继承这些权限）：</p>
          <div className="max-h-96 overflow-y-auto space-y-2">
            {permList.map((p, i) => (
              <div key={p.group_id} className="flex items-center justify-between px-4 py-3 rounded-lg border border-gray-200 bg-white">
                <span className="text-sm font-medium text-gray-700">{p.group_name}</span>
                <select value={p.permission}
                  onChange={(e) => { const nl = [...permList]; nl[i] = {...nl[i], permission: e.target.value}; setPermList(nl) }}
                  className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 custom-select bg-white">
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

      <Modal open={membersModalOpen} onClose={() => setMembersModalOpen(false)} title={`成员列表 - ${currentUG?.name}`}>
        <div className="space-y-3">
          {members.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">该用户组暂无成员</p>
          ) : (
            <div className="space-y-2">
              {members.map(m => (
                <div key={m.id} className="flex items-center gap-3 px-4 py-3 rounded-lg border border-gray-200 bg-white">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-cyan-400 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
                    {(m.display_name || m.username || 'U')[0].toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-800">{m.display_name || m.username}</div>
                    <div className="text-xs text-gray-500">{m.username}</div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${m.is_admin ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
                    {m.is_admin ? '管理员' : '普通用户'}
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end pt-2">
            <button onClick={() => setMembersModalOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">关闭</button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} onConfirm={() => handleDelete(deleteConfirm)}
        title="删除用户组" message={`确定要删除用户组「${deleteConfirm?.name}」吗？`} confirmText="删除" danger />
    </div>
  )
}
