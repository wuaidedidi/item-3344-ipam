import { useState } from 'react'
import { useNavigate, useLocation, Outlet } from 'react-router-dom'
import { useAuthStore } from '../store/auth'
import {
  LayoutDashboard, Network, Globe, FolderTree, Users, UsersRound,
  User, LogOut, Menu, X, ChevronRight
} from 'lucide-react'

const adminMenus = [
  { path: '/dashboard', label: '仪表板', icon: LayoutDashboard },
  { path: '/ip-addresses', label: 'IP地址管理', icon: Globe },
  { path: '/subnets', label: '网段管理', icon: Network },
  { path: '/groups', label: '分组管理', icon: FolderTree },
  { path: '/users', label: '用户管理', icon: Users },
  { path: '/user-groups', label: '用户组管理', icon: UsersRound },
  { path: '/profile', label: '个人中心', icon: User },
]

const userMenus = [
  { path: '/dashboard', label: '仪表板', icon: LayoutDashboard },
  { path: '/ip-addresses', label: 'IP地址管理', icon: Globe },
  { path: '/subnets', label: '网段管理', icon: Network },
  { path: '/groups', label: '分组管理', icon: FolderTree },
  { path: '/profile', label: '个人中心', icon: User },
]

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()

  const menus = user?.is_admin ? adminMenus : userMenus

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const handleNav = (path) => {
    navigate(path)
    setMobileOpen(false)
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-700/50">
        <div className="w-9 h-9 bg-gradient-to-br from-blue-400 to-cyan-400 rounded-lg flex items-center justify-center shadow-lg">
          <Network className="w-5 h-5 text-white" />
        </div>
        {sidebarOpen && (
          <div className="overflow-hidden">
            <h1 className="text-base font-bold text-white tracking-wide">IPAM</h1>
            <p className="text-[11px] text-slate-400">IP地址管理系统</p>
          </div>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {menus.map((item) => {
          const isActive = location.pathname === item.path
          const Icon = item.icon
          return (
            <button
              key={item.path}
              onClick={() => handleNav(item.path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group ${
                isActive
                  ? 'bg-blue-600/20 text-blue-400 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
              }`}
            >
              <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-white'}`} />
              {sidebarOpen && <span>{item.label}</span>}
              {sidebarOpen && isActive && <ChevronRight className="w-4 h-4 ml-auto text-blue-400" />}
            </button>
          )
        })}
      </nav>

      <div className="px-3 py-4 border-t border-slate-700/50">
        <div className={`flex items-center gap-3 px-3 py-2 ${sidebarOpen ? '' : 'justify-center'}`}>
          <div className="w-8 h-8 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
            {(user?.display_name || user?.username || 'U')[0].toUpperCase()}
          </div>
          {sidebarOpen && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user?.display_name || user?.username}</p>
              <p className="text-xs text-slate-400">{user?.is_admin ? '管理员' : '普通用户'}</p>
            </div>
          )}
          {sidebarOpen && (
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-700/50 transition-all"
              title="退出登录"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:flex flex-col bg-slate-800 shadow-xl transition-all duration-300 ${sidebarOpen ? 'w-60' : 'w-[68px]'}`}>
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-[8000]">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-60 h-full bg-slate-800 shadow-xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white shadow-sm border-b border-gray-200 px-4 lg:px-6 py-3 flex items-center gap-4 sticky top-0 z-30">
          <button
            onClick={() => { if (window.innerWidth < 1024) setMobileOpen(!mobileOpen); else setSidebarOpen(!sidebarOpen); }}
            className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-all"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="flex-1">
            <h2 className="text-base font-semibold text-gray-800">
              {menus.find(m => m.path === location.pathname)?.label || 'IPAM'}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500 hidden sm:inline">{user?.display_name || user?.username}</span>
            <div className="w-8 h-8 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
              {(user?.display_name || user?.username || 'U')[0].toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
