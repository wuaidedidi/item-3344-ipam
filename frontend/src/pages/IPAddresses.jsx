import { useState, useEffect } from 'react'
import { api, showSuccess, showError } from '../api'
import { useAuthStore } from '../store/auth'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import { Plus, Pencil, Trash2, Search, Globe, Filter } from 'lucide-react'

export default function IPAddresses() {
  const [ips, setIps] = useState([])
  const [groups, setGroups] = useState([])
  const [permissions, setPermissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [filterGroup, setFilterGroup] = useState('')
  const [searchText, setSearchText] = useState('')
  const { user } = useAuthStore()
  const isAdmin = user?.is_admin

  const [form, setForm] = useState({
    ip_addr: '', ip_end: '', group_id: '', user_name: '',
    department: '', contact: '', description: '', status: 1
  })

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    try {
      const [ipRes, groupRes, permRes] = await Promise.all([
        api.get('/ip-addresses'),
        api.get('/groups'),
        api.get('/my-permissions'),
      ])
      setIps(ipRes.data || [])
      setGroups(groupRes.data || [])
      setPermissions(permRes.data || [])
    } catch { /* handled */ } finally { setLoading(false) }
  }

  const canWriteGroup = (groupId) => {
    if (isAdmin) return true
    return permissions.some(p => p.group_id === groupId && p.permission === 'write')
  }

  const getWritableGroups = () => {
    if (isAdmin) return groups
    return groups.filter(g => permissions.some(p => p.group_id === g.id && p.permission === 'write'))
  }

  const getGroupName = (id) => groups.find(g => g.id === id)?.name || '-'

  const openCreate = () => {
    const writableGroups = getWritableGroups()
    setEditItem(null)
    setForm({
      ip_addr: '', ip_end: '', group_id: writableGroups.length > 0 ? writableGroups[0].id : '',
      user_name: '', department: '', contact: '', description: '', status: 1
    })
    setModalOpen(true)
  }

  const openEdit = (item) => {
    setEditItem(item)
    setForm({
      ip_addr: item.ip_addr, ip_end: item.ip_end || '', group_id: item.group_id,
      user_name: item.user_name || '', department: item.department || '',
      contact: item.contact || '', description: item.description || '', status: item.status
    })
    setModalOpen(true)
  }

  const handleSubmit = async () => {
    if (!form.ip_addr.trim()) { showError('请输入IP地址'); return }
    if (!form.group_id) { showError('请选择所属分组'); return }
    try {
      const payload = { ...form, group_id: Number(form.group_id), status: Number(form.status) }
      if (editItem) {
        await api.put(`/ip-addresses/${editItem.id}`, payload)
        showSuccess('IP记录更新成功')
      } else {
        await api.post('/ip-addresses', payload)
        showSuccess('IP地址添加成功')
      }
      setModalOpen(false)
      loadData()
    } catch { /* handled */ }
  }

  const handleDelete = async (item) => {
    try {
      await api.delete(`/ip-addresses/${item.id}`)
      showSuccess('IP记录已删除')
      loadData()
    } catch { /* handled */ }
  }

  const filtered = ips.filter(ip => {
    if (filterGroup && ip.group_id !== Number(filterGroup)) return false
    if (searchText) {
      const s = searchText.toLowerCase()
      return (ip.ip_addr || '').toLowerCase().includes(s) ||
        (ip.ip_end || '').toLowerCase().includes(s) ||
        (ip.user_name || '').toLowerCase().includes(s) ||
        (ip.department || '').toLowerCase().includes(s) ||
        (ip.description || '').toLowerCase().includes(s)
    }
    return true
  })

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 w-full sm:w-auto">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text" placeholder="搜索IP、使用人、单位..."
              value={searchText} onChange={(e) => setSearchText(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              value={filterGroup} onChange={(e) => setFilterGroup(e.target.value)}
              className="pl-9 pr-9 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 custom-select bg-white"
            >
              <option value="">全部分组</option>
              {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
        </div>
        {getWritableGroups().length > 0 && (
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm shrink-0">
            <Plus className="w-4 h-4" /> 添加IP
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50/80">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">IP地址</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">结束IP</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">分组</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">使用人</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">单位</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">联系方式</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">说明</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr><td colSpan="9" className="px-4 py-12 text-center text-sm text-gray-400">
                  <Globe className="w-10 h-10 mx-auto mb-2 text-gray-300" />暂无IP地址记录
                </td></tr>
              ) : filtered.map((ip) => (
                <tr key={ip.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-4 py-3 text-sm font-mono font-medium text-gray-800">{ip.ip_addr}</td>
                  <td className="px-4 py-3 text-sm font-mono text-gray-600">{ip.ip_end || '-'}</td>
                  <td className="px-4 py-3"><span className="text-xs px-2 py-1 rounded-full bg-blue-50 text-blue-700 font-medium">{getGroupName(ip.group_id)}</span></td>
                  <td className="px-4 py-3 text-sm text-gray-700">{ip.user_name || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{ip.department || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{ip.contact || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-500 max-w-[200px] truncate">{ip.description || '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ip.status === 1 ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                      {ip.status === 1 ? '使用中' : '空闲'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {canWriteGroup(ip.group_id) && (
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEdit(ip)} className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-all" title="编辑">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeleteConfirm(ip)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all" title="删除">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editItem ? '编辑IP记录' : '添加IP地址'} width="max-w-xl">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">IP地址 *</label>
              <input type="text" value={form.ip_addr} onChange={(e) => setForm({...form, ip_addr: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                placeholder="如: 192.168.1.10" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">结束IP（范围）</label>
              <input type="text" value={form.ip_end} onChange={(e) => setForm({...form, ip_end: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                placeholder="可选，如: 192.168.1.20" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">所属分组 *</label>
            <select value={form.group_id} onChange={(e) => setForm({...form, group_id: e.target.value})}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 custom-select bg-white">
              <option value="">请选择分组</option>
              {getWritableGroups().map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">使用人</label>
              <input type="text" value={form.user_name} onChange={(e) => setForm({...form, user_name: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" placeholder="使用人姓名" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">单位/部门</label>
              <input type="text" value={form.department} onChange={(e) => setForm({...form, department: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" placeholder="所属部门" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">联系方式</label>
              <input type="text" value={form.contact} onChange={(e) => setForm({...form, contact: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" placeholder="电话或邮箱" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">状态</label>
              <select value={form.status} onChange={(e) => setForm({...form, status: Number(e.target.value)})}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 custom-select bg-white">
                <option value={1}>使用中</option>
                <option value={0}>空闲</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">备注说明</label>
            <textarea value={form.description} onChange={(e) => setForm({...form, description: e.target.value})}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none"
              rows={2} placeholder="备注信息" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">取消</button>
            <button onClick={handleSubmit} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors">
              {editItem ? '保存修改' : '添加'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)}
        onConfirm={() => handleDelete(deleteConfirm)}
        title="删除IP记录" message={`确定要删除IP地址 ${deleteConfirm?.ip_addr} 的记录吗？此操作不可撤销。`}
        confirmText="删除" danger
      />
    </div>
  )
}
