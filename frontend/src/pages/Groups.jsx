import { useState, useEffect } from 'react'
import { api, showSuccess, showError } from '../api'
import { useAuthStore } from '../store/auth'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import { Plus, Pencil, Trash2, FolderTree, Search, Link2 } from 'lucide-react'

export default function Groups() {
  const [groups, setGroups] = useState([])
  const [subnets, setSubnets] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [subnetModalOpen, setSubnetModalOpen] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [searchText, setSearchText] = useState('')
  const [currentGroup, setCurrentGroup] = useState(null)
  const [selectedSubnets, setSelectedSubnets] = useState([])
  const { user } = useAuthStore()
  const isAdmin = user?.is_admin

  const [form, setForm] = useState({ name: '', description: '' })

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    try {
      const [gRes, sRes] = await Promise.all([api.get('/groups'), api.get('/subnets')])
      setGroups(gRes.data || [])
      setSubnets(sRes.data || [])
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

  const openSubnetAssign = async (group) => {
    setCurrentGroup(group)
    try {
      const res = await api.get(`/groups/${group.id}/subnets`)
      setSelectedSubnets((res.data || []).map(s => s.id))
    } catch { setSelectedSubnets([]) }
    setSubnetModalOpen(true)
  }

  const handleSubmit = async () => {
    if (!form.name.trim()) { showError('请输入分组名称'); return }
    try {
      if (editItem) {
        await api.put(`/groups/${editItem.id}`, form)
        showSuccess('分组更新成功')
      } else {
        await api.post('/groups', form)
        showSuccess('分组创建成功')
      }
      setModalOpen(false)
      loadData()
    } catch { /* handled */ }
  }

  const handleSubnetSave = async () => {
    try {
      await api.put(`/groups/${currentGroup.id}/subnets`, { subnet_ids: selectedSubnets })
      showSuccess('网段分配更新成功')
      setSubnetModalOpen(false)
      loadData()
    } catch { /* handled */ }
  }

  const toggleSubnet = (id) => {
    setSelectedSubnets(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id])
  }

  const handleDelete = async (item) => {
    try {
      await api.delete(`/groups/${item.id}`)
      showSuccess('分组已删除')
      loadData()
    } catch { /* handled */ }
  }

  const filtered = groups.filter(g => {
    if (!searchText) return true
    const q = searchText.toLowerCase()
    return g.name.toLowerCase().includes(q) || (g.description || '').toLowerCase().includes(q)
  })

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="搜索分组..." value={searchText} onChange={(e) => setSearchText(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
        </div>
        {isAdmin && (
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm shrink-0">
            <Plus className="w-4 h-4" /> 新建分组
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full flex flex-col items-center py-16 text-gray-400">
            <FolderTree className="w-12 h-12 mb-3 text-gray-300" />
            <p className="text-sm">暂无分组</p>
          </div>
        ) : filtered.map((g) => (
          <div key={g.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-sm">
                  <FolderTree className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-800">{g.name}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">{g.description || '无描述'}</p>
                </div>
              </div>
              {isAdmin && (
                <div className="flex items-center gap-0.5">
                  <button onClick={() => openSubnetAssign(g)} className="p-1.5 rounded-lg text-gray-400 hover:text-cyan-600 hover:bg-cyan-50 transition-all" title="分配网段">
                    <Link2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => openEdit(g)} className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-all" title="编辑">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => setDeleteConfirm(g)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all" title="删除">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
            <div className="flex items-center gap-4 mt-4 pt-3 border-t border-gray-100">
              <span className="text-xs text-gray-500">网段: <span className="font-semibold text-gray-700">{g.subnet_count || 0}</span></span>
              <span className="text-xs text-gray-500">IP: <span className="font-semibold text-gray-700">{g.ip_count || 0}</span></span>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editItem ? '编辑分组' : '新建分组'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">分组名称 *</label>
            <input type="text" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" placeholder="输入分组名称" />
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

      <Modal open={subnetModalOpen} onClose={() => setSubnetModalOpen(false)} title={`分配网段 - ${currentGroup?.name}`}>
        <div className="space-y-3">
          <p className="text-sm text-gray-500">选择要分配到该分组的网段（可多选）：</p>
          <div className="max-h-80 overflow-y-auto space-y-2">
            {subnets.map(s => (
              <label key={s.id} className={`flex items-center gap-3 px-4 py-3 rounded-lg border cursor-pointer transition-all ${selectedSubnets.includes(s.id) ? 'bg-blue-50 border-blue-300' : 'bg-white border-gray-200 hover:bg-gray-50'}`}>
                <input type="checkbox" checked={selectedSubnets.includes(s.id)} onChange={() => toggleSubnet(s.id)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500" />
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-800">{s.name}</div>
                  <div className="text-xs text-gray-500 font-mono">{s.cidr}</div>
                </div>
              </label>
            ))}
            {subnets.length === 0 && <p className="text-sm text-gray-400 text-center py-4">暂无可分配的网段</p>}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setSubnetModalOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">取消</button>
            <button onClick={handleSubnetSave} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors">保存分配</button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} onConfirm={() => handleDelete(deleteConfirm)}
        title="删除分组" message={`确定要删除分组「${deleteConfirm?.name}」吗？`} confirmText="删除" danger />
    </div>
  )
}
