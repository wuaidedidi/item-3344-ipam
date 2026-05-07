import { useState, useEffect } from 'react'
import { api, showSuccess, showError } from '../api'
import { useAuthStore } from '../store/auth'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import { Plus, Pencil, Trash2, Network, Search } from 'lucide-react'

export default function Subnets() {
  const [subnets, setSubnets] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [searchText, setSearchText] = useState('')
  const { user } = useAuthStore()
  const isAdmin = user?.is_admin

  const [form, setForm] = useState({ cidr: '', name: '', description: '', gateway: '', dns: '', vlan: '' })

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    try {
      const res = await api.get('/subnets')
      setSubnets(res.data || [])
    } catch { /* handled */ } finally { setLoading(false) }
  }

  const openCreate = () => {
    setEditItem(null)
    setForm({ cidr: '', name: '', description: '', gateway: '', dns: '', vlan: '' })
    setModalOpen(true)
  }

  const openEdit = (item) => {
    setEditItem(item)
    setForm({ cidr: item.cidr, name: item.name, description: item.description || '', gateway: item.gateway || '', dns: item.dns || '', vlan: item.vlan || '' })
    setModalOpen(true)
  }

  const handleSubmit = async () => {
    if (!form.cidr.trim()) { showError('请输入CIDR'); return }
    if (!form.name.trim()) { showError('请输入网段名称'); return }
    try {
      if (editItem) {
        await api.put(`/subnets/${editItem.id}`, form)
        showSuccess('网段更新成功')
      } else {
        await api.post('/subnets', form)
        showSuccess('网段创建成功')
      }
      setModalOpen(false)
      loadData()
    } catch { /* handled */ }
  }

  const handleDelete = async (item) => {
    try {
      await api.delete(`/subnets/${item.id}`)
      showSuccess('网段已删除')
      loadData()
    } catch { /* handled */ }
  }

  const filtered = subnets.filter(s => {
    if (!searchText) return true
    const q = searchText.toLowerCase()
    return s.cidr.toLowerCase().includes(q) || s.name.toLowerCase().includes(q) || (s.description || '').toLowerCase().includes(q)
  })

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="搜索网段..." value={searchText} onChange={(e) => setSearchText(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
        </div>
        {isAdmin && (
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm shrink-0">
            <Plus className="w-4 h-4" /> 新建网段
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50/80">
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">CIDR</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">名称</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">描述</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">网关</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">DNS</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">VLAN</th>
                {isAdmin && <th className="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">操作</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr><td colSpan={isAdmin ? 7 : 6} className="px-5 py-12 text-center text-sm text-gray-400">
                  <Network className="w-10 h-10 mx-auto mb-2 text-gray-300" />暂无网段
                </td></tr>
              ) : filtered.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-5 py-3 text-sm font-mono font-medium text-gray-800">{s.cidr}</td>
                  <td className="px-5 py-3 text-sm text-gray-700 font-medium">{s.name}</td>
                  <td className="px-5 py-3 text-sm text-gray-500 max-w-[200px] truncate">{s.description || '-'}</td>
                  <td className="px-5 py-3 text-sm font-mono text-gray-600">{s.gateway || '-'}</td>
                  <td className="px-5 py-3 text-sm font-mono text-gray-600">{s.dns || '-'}</td>
                  <td className="px-5 py-3"><span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">{s.vlan || '-'}</span></td>
                  {isAdmin && (
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-all"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => setDeleteConfirm(s)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editItem ? '编辑网段' : '新建网段'}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">CIDR *</label>
              <input type="text" value={form.cidr} onChange={(e) => setForm({...form, cidr: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" placeholder="如: 192.168.1.0/24" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">名称 *</label>
              <input type="text" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" placeholder="网段名称" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
            <input type="text" value={form.description} onChange={(e) => setForm({...form, description: e.target.value})}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" placeholder="可选" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">网关</label>
              <input type="text" value={form.gateway} onChange={(e) => setForm({...form, gateway: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" placeholder="如: 192.168.1.1" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">DNS</label>
              <input type="text" value={form.dns} onChange={(e) => setForm({...form, dns: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" placeholder="如: 8.8.8.8" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">VLAN</label>
              <input type="text" value={form.vlan} onChange={(e) => setForm({...form, vlan: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" placeholder="如: VLAN10" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">取消</button>
            <button onClick={handleSubmit} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors">{editItem ? '保存' : '创建'}</button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} onConfirm={() => handleDelete(deleteConfirm)}
        title="删除网段" message={`确定要删除网段 ${deleteConfirm?.cidr} (${deleteConfirm?.name}) 吗？`} confirmText="删除" danger />
    </div>
  )
}
