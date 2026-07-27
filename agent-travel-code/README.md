# Agent Travel Demo v2.0

旅行规划 Agent 教学演示系统。支持在同一界面下对比 `原生 LLM` 与 `ReAct Agent` 的回答效果，并查看 Agent 的思考过程、工具调用轨迹和流式输出。

## 核心功能

- **LLM / Agent 双模式对话** - 随时切换原生 LLM 与 ReAct Agent
- **对比执行** - 并行展示 LLM 与 Agent 的输出结果
- **ReAct 过程可视化** - 展示 Thought / Action / Observation 过程
- **工具台测试** - 独立测试内置工具和参数
- **系统设置** - Web UI 管理模型、Base URL、推理轮次和 API Key
- **流式输出** - SSE 实时返回生成结果和中间事件

## 内置工具

- **get_weather** - 查询城市天气（依赖高德 API）
- **search_attractions** - 搜索景点并支持预算筛选（依赖高德 API）
- **search_hotels** - 搜索酒店并支持价格筛选（本地 mock 数据）
- **search_transport** - 查询城市间交通（高德 + Tavily）
- **calculate** - 安全数学表达式计算

## 技术栈

| 层 | 技术 |
|---|------|
| 前端 | React 18 + TypeScript + Vite + Tailwind CSS + Zustand |
| 后端 | FastAPI + Python |
| Agent | ReAct（Reasoning + Acting） |
| LLM | OpenAI 兼容 API（可配置） |
| 实时通信 | SSE（StreamingResponse） |
| 外部工具 | AMap / Tavily |

## 项目结构

```text
agent-travel-code/
├── backend/                 # 后端 (FastAPI)
│   ├── app/
│   │   ├── api/             # API 端点 (chat, compare, agent, tools, settings)
│   │   ├── services/        # 业务逻辑 (LLM, ReAct, 工具注册, 外部客户端)
│   │   ├── config/          # 配置管理
│   │   ├── tools/           # 内置工具实现
│   │   └── main.py          # FastAPI 入口
│   ├── data/                # 运行时数据与配置
│   ├── tests/               # 后端测试
│   ├── requirements.txt
│   └── .env.example
├── frontend/                # 前端 (React + Vite)
│   ├── src/                 # 页面、hooks、stores、API 客户端
│   ├── public/
│   ├── package.json
│   └── .env.example
├── scripts/                 # 启动脚本
│   ├── start-macos-linux.sh
│   ├── start-windows.bat
│   └── start-fullstack.sh   # 兼容旧入口，转发到 start-macos-linux.sh
└── README.md
```

## 快速开始

### 环境要求

- Python 3.10+
- Node.js 18+

### 一键启动（推荐）

#### macOS / Linux

```bash
# 首次运行添加执行权限
chmod +x scripts/start-macos-linux.sh

# 启动服务
./scripts/start-macos-linux.sh
```

#### Windows

```bash
# 双击运行或在命令行执行
scripts\start-windows.bat
```

启动后访问：
- **前端界面**: http://127.0.0.1:5173
- **后端 API**: http://127.0.0.1:8000
- **API 文档**: http://127.0.0.1:8000/docs

> 提示：首次启动后，请先在页面里配置模型相关参数和 API Key，Agent 与外部工具能力才能完整工作。

### 手动分步启动

如需开发调试，可手动启动前后端。

#### 后端

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

#### 前端

```bash
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

## 环境变量

### 后端 `backend/.env`

可参考 `backend/.env.example`：

```env
OPENAI_API_KEY=your_api_key_here
OPENAI_BASE_URL=https://api.openai.com/v1
MODEL_NAME=gpt-4o-mini
AMAP_API_KEY=your_amap_api_key_here
TAVILY_API_KEY=your_tavily_api_key_here
HTTP_TIMEOUT_SECONDS=10
TAVILY_MAX_RESULTS=5
```

### 前端 `frontend/.env`

可参考 `frontend/.env.example`：

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

## 使用流程

1. **配置模型** - 在设置页填写 LLM API Key、Base URL、模型名和工具相关 Key
2. **选择模式** - 在对话页选择 `llm` 或 `agent`
3. **开始提问** - 输入旅行规划问题，查看流式返回
4. **对比效果** - 使用对比执行观察 LLM 与 Agent 的差异
5. **查看过程** - 在 Agent 输出中查看思考链路和工具调用轨迹
6. **测试工具** - 在工具台单独验证天气、景点、酒店、交通等工具行为

## 自定义端口

脚本支持通过环境变量覆盖默认端口：

```bash
BACKEND_PORT=9000 FRONTEND_PORT=3000 ./scripts/start-macos-linux.sh
```

Windows 可先设置环境变量后再运行：

```bat
set BACKEND_PORT=9000
set FRONTEND_PORT=3000
scripts\start-windows.bat
```

## API 端点

| 方法 | 路径 | 描述 |
|------|------|------|
| POST | `/api/chat` | 统一对话接口（`llm` / `agent`） |
| POST | `/api/compare` | 并行对比 LLM 与 Agent |
| POST | `/api/agent/run` | 单独运行 ReAct Agent |
| GET | `/api/tools/list` | 获取工具列表 |
| POST | `/api/tools/{tool_name}/test` | 测试指定工具 |
| GET | `/api/settings` | 读取当前设置（敏感字段掩码） |
| POST | `/api/settings` | 更新系统设置 |
| GET | `/health` | 健康检查 |

## 常见问题

### 1. 启动脚本首次运行较慢

这是正常现象。脚本会自动创建 `backend/.venv` 并安装 Python / Node 依赖。

### 2. 后端无法调用真实工具

请确认已经正确配置：

- `AMAP_API_KEY`
- `TAVILY_API_KEY`
- `OPENAI_API_KEY`

### 3. 前端无法连接后端

请检查：

- 后端是否已成功启动在 `127.0.0.1:8000`
- `frontend/.env` 或启动脚本里的 `VITE_API_BASE_URL` 是否和后端地址一致
- 是否手动修改了 `BACKEND_PORT` 或 `FRONTEND_PORT`

## License

MIT
