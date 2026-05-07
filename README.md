# 🌐 IPAM — 企业级IP地址管理系统

> **一站式网络IP资源管理平台，支持网段划分、分组管理、细粒度权限控制，助力网络运维高效协作。**

---

## 🏗️ 系统架构

```mermaid
flowchart LR
    User([用户浏览器]) -->|HTTP :80| Nginx[Nginx 前端]
    Nginx -->|/api 代理| Backend[Go Gin 后端 :8000]
    Backend -->|GORM ORM| SQLite[(SQLite 数据库)]
    Backend -->|JWT 认证| Auth[认证中间件]
```

### 核心模块职责

| 模块 | 职责 |
|------|------|
| **认证模块** | 用户登录/注册、JWT Token 签发与校验、密码加密 |
| **用户管理** | 用户 CRUD、角色分配、状态管理 |
| **用户组管理** | 用户组 CRUD、成员管理、组级权限分配 |
| **分组管理** | IP分组 CRUD、网段分配 |
| **网段管理** | 网段(CIDR) CRUD、网关/DNS/VLAN 信息 |
| **IP地址管理** | 单IP/IP范围记录、网段校验、使用人信息 |
| **权限引擎** | 直接权限 + 用户组继承权限合并计算 |

---

## 💾 数据库设计

```mermaid
erDiagram
    users ||--o{ user_permissions : "直接权限"
    users ||--o{ user_user_groups : "加入用户组"
    user_groups ||--o{ user_user_groups : "包含成员"
    user_groups ||--o{ user_group_permissions : "组权限"
    groups ||--o{ user_permissions : "被授权"
    groups ||--o{ user_group_permissions : "被授权"
    groups ||--o{ group_subnets : "包含网段"
    groups ||--o{ ip_addresses : "包含IP"
    subnets ||--o{ group_subnets : "分配到分组"

    users {
        uint id PK
        string username UK
        string password
        string display_name
        string email
        string phone
        bool is_admin
        int status
    }
    groups {
        uint id PK
        string name UK
        string description
    }
    subnets {
        uint id PK
        string cidr
        string name
        string gateway
        string dns
        string vlan
    }
    ip_addresses {
        uint id PK
        string ip_addr
        string ip_end
        uint group_id FK
        string user_name
        string department
        string contact
    }
    user_groups {
        uint id PK
        string name UK
        string description
    }
```

- **数据库类型**: SQLite（纯 Go 实现，零 CGO 依赖）
- **ORM**: GORM
- **持久化**: SQLite 数据文件位于 `/app/data/ipam.db`

---

## 🛠 技术栈

| 层级 | 技术 |
|------|------|
| **Frontend** | React 18 + Vite + TailwindCSS + Zustand + Lucide Icons |
| **Backend** | Go 1.22 + Gin + GORM + JWT |
| **Database** | SQLite (github.com/glebarez/sqlite — 纯 Go, 无 CGO) |
| **Infra** | Docker + Nginx + Debian |

---

## 🚀 启动指南

### ⚡ Quick Start

1. 确保 **Docker Desktop** 已启动
2. 将 `repo.zip` 解压到当前目录，确认得到 `repo/` 目录
3. 在当前目录执行：
   ```bash
   docker build -t ipam-3344 .
   docker run --rm -p 3000:80 -p 8000:8000 ipam-3344
   ```
4. 等待构建完成（首次约 2-5 分钟）

### 🔗 服务地址

| 服务 | 地址 |
|------|------|
| **前端** | http://localhost:3000 |
| **后端 API** | http://localhost:8000/api |

### 🧪 测试账号

| 角色 | 用户名 | 密码 |
|------|--------|------|
| **管理员** | admin | 123456 |
| **普通用户** | zhangsan | user123 |
| **普通用户** | lisi | user123 |

---

## 📷 核心功能

### 1. IP地址管理
- 支持**单个IP**和**IP范围**记录
- 包含使用人、单位、联系方式、备注等详细字段
- **网段校验**：确保IP地址在所属分组的网段范围内
- 按分组筛选、关键字搜索

### 2. 网段与分组管理
- CIDR 格式网段管理，含网关、DNS、VLAN 信息
- 分组管理，支持将网段分配到一个或多个分组
- **分组IP限制**：每个分组中只能添加已分配给该分组的网段内的IP

### 3. 用户与权限系统
- **用户管理**：管理员创建用户，分配角色
- **用户组管理**：创建用户组，将用户加入用户组
- **直接权限分配**：为用户单独分配对分组的只读/可写权限
- **用户组权限分配**：为用户组分配对分组的只读/可写权限
- **权限继承**：用户最终权限 = 直接权限 ∪ 用户组权限（取最高级别）
- **管理员**：拥有所有分组的完整读写权限

### 4. 个人中心
- 修改显示名称、邮箱、手机号
- 修改密码（需验证旧密码）
- 数据修改后全局同步显示

---

## 📁 项目结构

```
label-3344/
├── README.md                    # 项目文档
├── backend/                     # Go 后端
│   ├── go.mod
│   ├── main.go                  # 入口：路由注册、服务启动
│   ├── config/config.go         # 配置加载
│   ├── database/
│   │   ├── database.go          # 数据库初始化、AutoMigrate
│   │   └── seed.go              # 演示数据填充
│   ├── middleware/
│   │   ├── auth.go              # JWT 认证 + AdminOnly 中间件
│   │   └── logger.go            # 结构化请求日志
│   ├── models/models.go         # GORM 数据模型定义
│   └── handlers/
│       ├── auth.go              # 登录/注册/个人信息
│       ├── user.go              # 用户 CRUD + 权限分配
│       ├── user_group.go        # 用户组 CRUD + 权限分配
│       ├── group.go             # 分组 CRUD + 网段分配
│       ├── subnet.go            # 网段 CRUD
│       ├── ip_address.go        # IP地址 CRUD + 网段校验
│       ├── permission.go        # 权限计算引擎
│       └── dashboard.go         # 仪表板统计
└── frontend/                    # React 前端
    ├── nginx.conf               # Nginx 配置（SPA + API代理）
    ├── package.json
    └── src/
        ├── main.jsx             # 入口
        ├── App.jsx              # 路由配置 + 权限守卫
        ├── api/index.js         # Axios 封装 + 错误拦截
        ├── store/auth.js        # Zustand 认证状态
        ├── components/
        │   ├── Layout.jsx       # 侧边栏 + 顶栏布局
        │   ├── Toast.jsx        # 全局消息通知
        │   ├── Modal.jsx        # 模态框
        │   └── ConfirmDialog.jsx # 确认对话框
        └── pages/
            ├── Login.jsx        # 登录/注册页
            ├── Dashboard.jsx    # 仪表板
            ├── IPAddresses.jsx  # IP地址管理
            ├── Subnets.jsx      # 网段管理
            ├── Groups.jsx       # 分组管理
            ├── Users.jsx        # 用户管理 (管理员)
            ├── UserGroups.jsx   # 用户组管理 (管理员)
            └── Profile.jsx      # 个人中心
```

---

## 🔧 专业工程实践

### 1. 日志系统
- 使用 **Logrus** 结构化日志，包含时间戳、级别、模块
- 请求日志中间件记录 HTTP 方法、路径、状态码、耗时、客户端IP
- 按严重级别分级输出（Info/Warn/Error）

### 2. 错误处理
- 统一 API 响应格式：`{code, message, data}`
- 前端 Axios 拦截器统一处理，消息去重（2秒内不重复显示）
- 删除前检查关联数据，返回友好错误信息
- 管理员不可取消自己的管理员权限或禁用自己的账户

### 3. 数据校验
- 后端：Gin Binding 验证 + 自定义校验（IP、CIDR、邮箱、手机号）
- 前端：表单提交前验证必填字段并给出 Toast 提示，空值可提交、有值则校验格式
- 所有模块新建/编辑弹窗均实现必填字段空值验证
- IP地址创建时校验是否在分组所属网段范围内

### 4. 接口设计
- RESTful API 风格
- JWT Bearer Token 认证
- 管理员专属路由通过 AdminOnly 中间件保护
- 非管理员用户基于权限引擎动态过滤数据

### 5. 生产级特性清单

| 特性 | 状态 |
|------|------|
| 单容器 Docker 部署 | ✅ |
| 数据持久化 (Volume) | ✅ |
| 单 Dockerfile 构建 | ✅ |
| 结构化日志 | ✅ |
| JWT 认证 | ✅ |
| RBAC 权限控制 | ✅ |
| 权限继承合并 | ✅ |
| 输入校验 | ✅ |
| 密码 BCrypt 加密 | ✅ |
| 响应式 UI | ✅ |
| 错误消息去重 | ✅ |
| 演示数据预填充 | ✅ |
| 纯 Go SQLite (零 CGO) | ✅ |
| Nginx 反向代理 | ✅ |
| 管理员自我保护 | ✅ |

---

## 🔑 关键实现路径

```
1. 数据模型设计 (9张表 + 关联关系)
   → 2. 认证系统 (JWT + BCrypt)
   → 3. 权限引擎 (直接权限 + 用户组权限合并)
   → 4. 网段校验逻辑 (net.ParseCIDR + Contains)
   → 5. 前端交互 (React + 路由守卫 + 权限UI适配)
   → 6. 单容器部署 (Nginx代理 + Go二进制 + SQLite持久化)
```
