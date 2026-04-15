# sync-canal-admin

sync-canal-go 监控系统前端，基于 TDesign React Starter 模板开发。

## 仓库地址

- **前端仓库**: https://github.com/gzdzh-cn/sync-canal-admin
- **后端仓库**: https://github.com/gzdzh-cn/sync-canal-go

![Dashboard](README/dashboard.png)

## 功能特性

### 多标签页系统
- 支持多标签页打开，类似典型后台管理系统
- 右键菜单支持：关闭、关闭其他、关闭右侧、关闭所有
- 标签页状态持久化到 localStorage
- 首页标签不可关闭

### 监控功能

#### 概览仪表盘 (`/monitor/dashboard`)

![Dashboard](README/dashboard.png)

- 服务状态实时展示（QPS、TPS、活跃目标、事件数、错误数）
- SSE 实时数据推送
- QPS/TPS 趋势图
- 事件统计饼图
- 同步目标状态列表
- 快捷入口导航

#### 事件监控 (`/monitor/events`)

![Events](README/events.png)

- 同步事件列表，支持分页
- 多维度筛选：时间范围、数据库、表、类型、状态
- 事件统计概览
- 事件详情查看

#### 延迟分析 (`/monitor/latency`)

![Latency](README/latency.png)

- 延迟统计：平均、最小、最大、P50、P90、P99
- 延迟趋势图
- 延迟分布饼图
- 支持按目标筛选

#### 错误排查 (`/monitor/errors`)

![Errors](README/errors.png)

- 错误列表，支持分页
- 多维度筛选：时间范围、数据库、表、解决状态
- 错误统计概览
- 错误详情查看（含堆栈信息）
- 标记错误已解决

#### 历史轨迹 (`/monitor/history`)

![History](README/history.png)

- 事件轨迹时间线
- 同步位置实时展示
- 支持时间范围和表筛选

#### 配置管理 (`/monitor/config`)

![Config](README/config.png)

- 监控配置查看与修改
- ClickHouse 连接配置

## 技术栈

- React 18
- TypeScript
- TDesign React
- Redux Toolkit
- React Router v6
- ECharts
- Axios
- Vite

## 开发

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm dev

# 构建生产版本
pnpm build
```

## 后端 API 代理

开发环境下，API 请求会代理到 `http://127.0.0.1:8000`。

修改 `vite.config.js` 中的 `proxy.target` 以更改后端地址。

## 目录结构

```
src/
├── components/          # 公共组件
│   ├── StatusCard/      # 状态卡片组件
│   └── TabBar/          # 多标签页组件
├── hooks/               # 自定义 Hooks
│   └── useSSE.ts        # SSE 实时推送 Hook
├── modules/             # Redux 模块
│   └── tabs/            # 标签页状态管理
├── pages/
│   └── Monitor/         # 监控页面
│       ├── Dashboard/   # 概览仪表盘
│       ├── Events/      # 事件监控
│       ├── Latency/     # 延迟分析
│       ├── Errors/      # 错误排查
│       ├── History/     # 历史轨迹
│       └── Config/      # 配置管理
├── router/              # 路由配置
│   └── modules/
│       └── monitor.ts   # 监控模块路由
├── services/            # API 服务
│   └── monitor.ts       # 监控 API
└── types/               # TypeScript 类型
    └── monitor.ts       # 监控类型定义
```

## 后端 API 接口

监控后端需要提供以下接口：

| 接口 | 方法 | 说明 |
|------|------|------|
| `/monitor/status` | GET | 服务状态 |
| `/monitor/health` | GET | 健康检查 |
| `/monitor/metrics` | GET | 实时指标 |
| `/monitor/events` | GET | 同步事件列表 |
| `/monitor/events/stats` | GET | 事件统计 |
| `/monitor/errors` | GET | 错误列表 |
| `/monitor/errors/stats` | GET | 错误统计 |
| `/monitor/errors/:id/resolve` | POST | 标记错误已解决 |
| `/monitor/position` | GET | 同步位置 |
| `/monitor/latency` | GET | 延迟统计 |
| `/monitor/targets` | GET | 目标状态 |
| `/monitor/config` | GET/POST | 配置管理 |
| `/monitor/stream` | SSE | 实时状态推送 |

## 部署方式

### 方式一: 从 Git 仓库部署

```bash
# 克隆前端仓库
git clone https://github.com/gzdzh-cn/sync-canal-admin.git

# 进入目录
cd sync-canal-admin

# 安装依赖
pnpm install

# 修改后端 API 地址（如需要）
vim vite.config.js

# 构建生产版本
pnpm build

# 部署 dist 目录到 Web 服务器
```

### 方式二: Docker 部署

```bash
# 克隆前端仓库
git clone https://github.com/gzdzh-cn/sync-canal-admin.git
cd sync-canal-admin

# 构建 Docker 镜像
docker build -t sync-canal-admin .

# 运行容器
docker run -d --name sync-canal-admin \
  -p 3000:80 \
  -e API_URL=http://your-backend:8000 \
  sync-canal-admin
```

### 方式三: Nginx 部署

```bash
# 构建生产版本
pnpm build

# 复制到 Nginx 目录
cp -r dist/* /usr/share/nginx/html/

# Nginx 配置示例
cat > /etc/nginx/conf.d/sync-canal-admin.conf << EOF
server {
    listen 80;
    server_name your-domain.com;
    
    root /usr/share/nginx/html;
    index index.html;
    
    # 前端路由
    location / {
        try_files \$uri \$uri/ /index.html;
    }
    
    # API 代理
    location /monitor/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
    }
}
EOF

# 重启 Nginx
nginx -s reload
```

## 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `VITE_API_URL` | 后端 API 地址 | `http://127.0.0.1:8000` |
| `VITE_APP_TITLE` | 应用标题 | `sync-canal-go 监控` |

## 注意事项

1. **后端服务**: 确保后端服务已启动并监听在正确端口
2. **API 代理**: 开发环境通过 Vite 代理，生产环境需要 Nginx 或其他反向代理
3. **SSE 连接**: 实时推送使用 SSE，需要确保网络支持长连接
4. **浏览器兼容**: 建议使用现代浏览器（Chrome、Firefox、Safari、Edge）
