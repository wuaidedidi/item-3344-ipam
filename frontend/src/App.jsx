import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/auth'
import ToastContainer from './components/Toast'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import IPAddresses from './pages/IPAddresses'
import Subnets from './pages/Subnets'
import Groups from './pages/Groups'
import UsersPage from './pages/Users'
import UserGroups from './pages/UserGroups'
import Profile from './pages/Profile'

function PrivateRoute({ children, adminOnly = false }) {
  const { token, user } = useAuthStore()
  if (!token) return <Navigate to="/login" replace />
  if (adminOnly && !user?.is_admin) return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  const { token } = useAuthStore()

  return (
    <HashRouter>
      <ToastContainer />
      <Routes>
        <Route path="/login" element={token ? <Navigate to="/dashboard" replace /> : <Login />} />
        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="ip-addresses" element={<IPAddresses />} />
          <Route path="subnets" element={<Subnets />} />
          <Route path="groups" element={<Groups />} />
          <Route path="users" element={<PrivateRoute adminOnly><UsersPage /></PrivateRoute>} />
          <Route path="user-groups" element={<PrivateRoute adminOnly><UserGroups /></PrivateRoute>} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<Navigate to={token ? "/dashboard" : "/login"} replace />} />
      </Routes>
    </HashRouter>
  )
}
