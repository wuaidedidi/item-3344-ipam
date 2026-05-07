import { useState, useEffect } from 'react'
import { api } from '../api'
import { useAuthStore } from '../store/auth'
import { Globe, Network, FolderTree, Users, Clock, MapPin } from 'lucide-react'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const { user } = useAuthStore()

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      const res = await api.get('/dashboard/stats')
      setStats(res.data)
    } catch { /* handled */ } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
      </div>
    )
  }

  const cards = [
    { label: 'IP地址记录', value: stats?.total_ips || 0, icon: Globe, color: 'from-blue-500 to-blue-600', bg: 'bg-blue-50' },
    { label: '网段数量', value: stats?.total_subnets || 0, icon: Network, color: 'from-cyan-500 to-cyan-600', bg: 'bg-cyan-50' },
    { label: '分组数量', value: stats?.total_groups || 0, icon: FolderTree, color: 'from-emerald-500 to-emerald-600', bg: 'bg-emerald-50' },
    ...(user?.is_admin ? [{ label: '用户数量', value: stats?.total_users || 0, icon: Users, color: 'from-amber-500 to-amber-600', bg: 'bg-amber-50' }] : []),
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">欢迎回来，{user?.display_name || user?.username}</h1>
          <p className="text-sm text-gray-500 mt-1">{user?.is_admin ? '管理员视图 - 可查看所有数据' : '用户视图 - 仅显示授权数据'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{card.label}</p>
                  <p className="text-3xl font-bold text-gray-800 mt-1">{card.value}</p>
                </div>
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center shadow-sm`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {stats?.recent_ips && stats.recent_ips.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
            <Clock className="w-5 h-5 text-gray-400" />
            <h3 className="text-base font-semibold text-gray-800">最近添加的IP</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50/80">
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">IP地址</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">使用人</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">单位</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">说明</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">添加时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {stats.recent_ips.map((ip) => (
                  <tr key={ip.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-blue-400" />
                        <span className="text-sm font-mono font-medium text-gray-800">
                          {ip.ip_addr}{ip.ip_end ? ` - ${ip.ip_end}` : ''}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-600">{ip.user_name || '-'}</td>
                    <td className="px-6 py-3 text-sm text-gray-600">{ip.department || '-'}</td>
                    <td className="px-6 py-3 text-sm text-gray-500 max-w-xs truncate">{ip.description || '-'}</td>
                    <td className="px-6 py-3 text-sm text-gray-400">{new Date(ip.created_at).toLocaleDateString('zh-CN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
