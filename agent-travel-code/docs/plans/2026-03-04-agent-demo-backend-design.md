# Agent 教学演示项目 - 后端设计文档

> **项目名称**: agent-demo (Agent 实战对比教学平台)
> **设计日期**: 2026-03-04
> **设计版本**: v1.0
> **前端实现**: Canvas (用户自行实现)
> **后端技术栈**: FastAPI + Python 3.10+ + OpenAI SDK

---

## 一、项目概述

### 1.1 项目目标

通过「旅行规划」场景，对比展示原生 LLM 与 Agent (ReAct) 的决策差异，帮助学习者理解：
- LLM 的局限性（无法验证数据、可能编造信息）
- Agent 的优势（工具调用、数据验证、推理链可追溯）
- ReAct 框架的完整循环（Observe → Think → Act → Verify）

### 1.2 核心功能

1. **对比体验**：左右分栏实时对比 LLM 和 Agent 的执行过程
2. **ReAct 详解**：展示 Agent 每一步的推理过程和工具调用
3. **工具台**：查看和测试 5 个内置工具
4. **系统设置**：配置 LLM API Key、模型、System Prompt

### 1.3 技术架构

```
┌─────────────────────────────────────────────────────────┐
│                    Canvas 前端 (用户实现)                  │
│  - 左右分栏对比 UI                                         │
│  - ReAct 时间线可视化                                      │
│  - 工具调用卡片                                            │
└─────────────────────────────────────────────────────────┘
                            ↓ SSE
┌─────────────────────────────────────────────────────────┐
│                    FastAPI 后端                           │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐ │
│  │ LLM Service │  │ ReAct Agent  │  │ Tools Registry │ │
│  └─────────────┘  └──────────────┘  └────────────────┘ │
│  ┌─────────────────────────────────────────────────────┐│
│  │           SSE Event Stream (10 种事件类型)            ││
│  └─────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────┐
│                    OpenAI API                             │
│  - gpt-4o-mini / gpt-4o / deepseek-chat                  │
│  - Function Calling                                       │
└─────────────────────────────────────────────────────────┘
```

---

## 二、SSE 事件设计（核心）

### 2.1 事件类型定义

基于深度推理分析，设计了 **10 种事件类型**，完整支持 Canvas 前端的所有 UI 需求：

```typescript
type SSEEvent =
  // 1. 执行控制事件
  | { type: 'start', source: 'llm' | 'agent', timestamp: string }
  | { type: 'done', source: 'llm' | 'agent', timestamp: string, stats?: ExecutionStats }

  // 2. LLM 流式输出
  | { type: 'chunk', source: 'llm', content: string, sequence: number, timestamp: string }

  // 3. ReAct 轮次控制
  | { type: 'round_start', source: 'agent', round: number, timestamp: string }
  | { type: 'round_end', source: 'agent', round: number, timestamp: string }

  // 4. ReAct 步骤
  | { type: 'step', source: 'agent', step_type: 'Observe' | 'Think' | 'Act' | 'Verify',
      round: number, sequence: number, content: string, timestamp: string }

  // 5. 工具调用（三阶段）
  | { type: 'tool_call_start', source: 'agent', tool: string, args: object,
      call_id: string, sequence: number, timestamp: string }
  | { type: 'tool_call_result', source: 'agent', tool: string, result: string,
      call_id: string, ok: boolean, duration_ms: number, sequence: number, timestamp: string }

  // 6. 统计信息
  | { type: 'stats_update', source: 'llm' | 'agent', stats: ExecutionStats, timestamp: string }

  // 7. 错误处理
  | { type: 'error', source: 'llm' | 'agent', error_type: string, message: string,
      recoverable: boolean, timestamp: string, context?: object }

interface ExecutionStats {
  llm_calls: number      // LLM 调用次数
  tool_calls: number     // 工具调用次数
  duration_ms: number    // 总耗时（毫秒）
  tokens_used?: number   // Token 使用量（可选）
}
```

### 2.2 事件设计理由

**为什么需要 10 种事件类型？**

1. **轮次分组** (`round_start` / `round_end`)
   - Figma UI 要求"按轮次分组，每组包含 4 步"
   - 前端需要知道何时开始/结束一个折叠区域

2. **工具调用三阶段** (`tool_call_start` / `tool_call_result`)
   - UI 要求显示"⏳ 执行中..." → "✓ 成功" 的状态变化
   - 需要分离"开始调用"和"返回结果"两个时刻

3. **统计信息** (`stats_update` / `done.stats`)
   - 底部统计栏需要"4次LLM调用·3次工具调用·耗时8.7s"
   - 需要实时或最终提供统计数据

4. **错误处理** (`error`)
   - 区分"业务失败"（无车票）和"系统错误"（API 超时）
   - 前端根据 `recoverable` 决定是否显示"重试"按钮

### 2.3 事件流示例

**完整的对比执行流程**：

```
时间轴  事件类型              source   关键字段
0ms     start                llm      -
0ms     start                agent    -
100ms   chunk                llm      content: "根据您的需求..."
200ms   round_start          agent    round: 1
300ms   chunk                llm      content: "我为您规划..."
400ms   step                 agent    step_type: "Observe", round: 1
500ms   chunk                llm      content: "第一天..."
600ms   step                 agent    step_type: "Think", round: 1
800ms   tool_call_start      agent    tool: "search_hotels", call_id: "call_001"
950ms   tool_call_result     agent    call_id: "call_001", ok: true, duration_ms: 150
1000ms  step                 agent    step_type: "Act", round: 1
1200ms  step                 agent    step_type: "Verify", round: 1
1300ms  round_end            agent    round: 1
...
2300ms  done                 llm      stats: {llm_calls: 1, duration_ms: 2300}
8700ms  done                 agent    stats: {llm_calls: 4, tool_calls: 3, duration_ms: 8700}
```

### 2.4 防止事件乱序机制

1. **全局序列号** (`sequence`)：每个事件携带递增序列号
2. **轮次标记** (`round`)：Agent 事件标识第几轮循环
3. **时间戳** (`timestamp`)：ISO 8601 格式，用于排序和调试
4. **调用 ID** (`call_id`)：工具调用的唯一标识，关联 start 和 result

**前端消费建议**：
```javascript
// 按 sequence 排序后再渲染
events.sort((a, b) => (a.sequence || 0) - (b.sequence || 0));
```

---

## 三、ReAct 编排器设计

### 3.1 核心类：ReActAgent

```python
class ReActAgent:
    """ReAct Agent 编排器"""

    def __init__(self, tools_registry, openai_client, model_name):
        self.tools_registry = tools_registry
        self.openai_client = openai_client
        self.model_name = model_name
        self.sequence = 0
        self.stats = ExecutionStats()

    async def run(self, user_message: str, max_rounds: int = 3) -> AsyncIterator[Dict]:
        """运行 ReAct 循环，yield SSE 事件"""
```

### 3.2 ReAct 四步循环

#### Step 1: Observe（观察环境）

**设计决策**：自动调用 `get_weather` 获取环境数据，无需 LLM 决策

```python
async def _observe_step(self, round_num, messages):
    # 自动获取天气信息
    observe_result = await self.tools_registry.execute("get_weather", {"city": "杭州"})

    yield {
        "type": "step",
        "source": "agent",
        "step_type": "Observe",
        "round": round_num,
        "content": f"[环境观察] {observe_result}",
        "sequence": self.sequence,
        "timestamp": utc_now_iso()
    }

    # 将观察结果加入对话历史
    messages.append({
        "role": "user",
        "content": f"[第{round_num}轮] 当前环境数据：\n{observe_result}\n\n请分析..."
    })
```

**优化建议**：未来可从 `user_message` 中提取城市名称，实现动态 Observe

#### Step 2: Think（分析推理）

**设计决策**：调用 LLM + Function Calling，让 LLM 决定是否调用工具

```python
async def _think_step(self, round_num, messages):
    self.stats.llm_calls += 1

    response = await self.openai_client.chat.completions.create(
        model=self.model_name,
        messages=messages,
        tools=self.tools_registry.to_openai_tools(),
        tool_choice="auto",
        temperature=0.3
    )

    think_content = response.choices[0].message.content or "（直接调用工具）"

    yield {
        "type": "step",
        "source": "agent",
        "step_type": "Think",
        "round": round_num,
        "content": think_content,
        "sequence": self.sequence,
        "timestamp": utc_now_iso()
    }

    # 将 Think 回复和 tool_calls 加入对话历史
    messages.append({
        "role": "assistant",
        "content": think_content,
        "tool_calls": [...]  # 如果有工具调用
    })
```

#### Step 3: Act（执行操作）

**设计决策**：执行 LLM 选择的工具调用，发送三阶段事件

```python
async def _act_step(self, round_num, tool_calls, messages):
    for tc in tool_calls:
        call_id = tc["id"]
        fn_name = tc["function"]["name"]
        fn_args = json.loads(tc["function"]["arguments"])

        # 1. 工具调用开始
        yield {
            "type": "tool_call_start",
            "source": "agent",
            "tool": fn_name,
            "args": fn_args,
            "call_id": call_id,
            "sequence": self.sequence,
            "timestamp": utc_now_iso()
        }

        # 2. 执行工具
        tool_start = time.time()
        try:
            result = await self.tools_registry.execute(fn_name, fn_args)
            ok = True
        except Exception as e:
            result = json.dumps({"error": str(e)}, ensure_ascii=False)
            ok = False

        tool_duration = int((time.time() - tool_start) * 1000)

        # 3. 工具调用结果
        yield {
            "type": "tool_call_result",
            "source": "agent",
            "tool": fn_name,
            "result": result,
            "ok": ok,
            "call_id": call_id,
            "duration_ms": tool_duration,
            "sequence": self.sequence,
            "timestamp": utc_now_iso()
        }

        # 4. 将结果加入对话历史
        messages.append({
            "role": "tool",
            "tool_call_id": call_id,
            "content": result
        })
```

#### Step 4: Verify（验证结果）

**设计决策**：再次调用 LLM，让其总结本轮结果

```python
async def _verify_step(self, round_num, messages):
    self.stats.llm_calls += 1

    messages.append({
        "role": "user",
        "content": "请简要总结和验证本轮操作的结果，以及对下一轮的预期。"
    })

    verify_resp = await self.openai_client.chat.completions.create(
        model=self.model_name,
        messages=messages,
        temperature=0.3
    )

    verify_content = verify_resp.choices[0].message.content or "验证完成。"

    yield {
        "type": "step",
        "source": "agent",
        "step_type": "Verify",
        "round": round_num,
        "content": verify_content,
        "sequence": self.sequence,
        "timestamp": utc_now_iso()
    }

    messages.append({"role": "assistant", "content": verify_content})
```

### 3.3 错误处理策略

1. **LLM API 错误**：发送 `error` 事件，标记 `recoverable: true`，跳过本轮
2. **工具执行失败**：发送 `tool_call_result` (ok=false) + `error` 事件，继续执行
3. **网络超时**：由 OpenAI SDK 自动重试，超过阈值后抛出异常

---

## 四、工具注册与执行机制

### 4.1 ToolsRegistry 设计

**复用来源**：量化交易项目的 `tools/registry.py`（已验证可用）

```python
class ToolsRegistry:
    def __init__(self):
        self._tools: Dict[str, Tool] = {}

    def register(self, name, description, parameters, handler):
        """注册工具"""

    def to_openai_tools(self) -> List[dict]:
        """转为 OpenAI Function Calling 格式"""

    async def execute(self, name, args) -> str:
        """执行工具，返回 JSON 字符串"""

    def list_tools(self) -> List[dict]:
        """列出所有工具（用于工具台页面）"""
```

### 4.2 内置工具定义

| 工具名 | 功能 | 参数 | 返回格式 |
|--------|------|------|---------|
| `get_weather` | 查询城市天气 | `city: str, date?: str` | `{"city": "杭州", "temperature": "18-24°C", ...}` |
| `search_attractions` | 搜索景点 | `city: str, budget?: int` | `{"city": "杭州", "attractions": [...]}` |
| `search_hotels` | 搜索酒店 | `city: str, price_max?: int` | `{"city": "杭州", "hotels": [...]}` |
| `search_transport` | 查询交通 | `from_city: str, to_city: str` | `{"from": "杭州", "to": "北京", "tickets": [...]}` |
| `calculate` | 数学计算 | `expression: str` | `{"expression": "258*3", "result": 774}` |

### 4.3 工具实现要点

1. **异步 handler**：所有工具使用 `async def`，支持未来扩展真实 API
2. **统一错误格式**：失败时返回 `{"error": "错误信息"}`
3. **安全计算**：`calculate` 工具使用白名单 + 空 `__builtins__` 防止代码注入
4. **边界情况**：
   - 无车票：`search_transport("杭州", "拉萨")` → `{"error": "暂无车次"}`
   - 预算不足：`search_attractions("杭州", budget=10)` → `{"error": "未找到符合预算的景点"}`

---

## 五、Mock 数据设计

### 5.1 数据覆盖范围

- **3 个主要城市**：杭州、北京、成都（完整数据）
- **1 个边界城市**：拉萨（仅天气数据，无交通）
- **每个城市**：5 个景点 + 3 个酒店 + 多条交通线路

### 5.2 边界情况设计

| 边界情况 | 触发条件 | 返回结果 | 教学目的 |
|---------|---------|---------|---------|
| 无车票 | `search_transport("杭州", "拉萨")` | `{"error": "暂无车次"}` | 展示 Agent 的错误处理 |
| 酒店满房 | 北京饭店（通过 `special` 字段标注） | 正常返回但带提示 | 展示数据验证 |
| 预算不足 | `search_attractions(budget=10)` | `{"error": "未找到符合预算的景点"}` | 展示参数验证 |

### 5.3 数据示例

```python
ATTRACTIONS = {
    "杭州": [
        {
            "name": "西湖",
            "price": 0,
            "hours": "全天",
            "rating": 4.9,
            "description": "世界文化遗产，免费开放",
            "tags": ["自然风光", "文化遗产", "必游"]
        },
        // ... 4 个更多景点
    ]
}

HOTELS = {
    "杭州": [
        {"name": "西湖国宾馆", "price_per_night": 1200, "rating": 4.8},
        {"name": "全季酒店", "price_per_night": 398, "rating": 4.5},
        {"name": "如家快捷", "price_per_night": 258, "rating": 4.2}
    ]
}

TRAIN_TICKETS = {
    "杭州-北京": [
        {"type": "高铁", "train_no": "G20", "duration": "5小时30分", "price": 538}
    ]
    // 注意：杭州-拉萨 故意不提供，用于测试边界情况
}
```

---

## 六、API 接口设计

### 6.1 接口总览

| 接口 | 方法 | 功能 | 返回格式 | 用途页面 |
|------|------|------|---------|---------|
| `/api/compare` | POST | LLM vs Agent 对比 | SSE 流 | ComparePage |
| `/api/agent/run` | POST | 单独运行 Agent | SSE 流 | AgentPage |
| `/api/tools` | GET | 获取工具列表 | JSON | ToolsPage |
| `/api/tools/{name}/test` | POST | 测试单个工具 | JSON | ToolsPage |
| `/api/settings` | GET | 获取配置 | JSON | SettingsPage |
| `/api/settings` | PUT | 更新配置 | JSON | SettingsPage |
| `/api/settings/test` | POST | 测试 LLM 连接 | JSON | SettingsPage |
| `/api/health` | GET | 健康检查 | JSON | 监控 |

### 6.2 核心接口详解

#### 6.2.1 对比 API

**请求**：
```json
POST /api/compare
{
  "message": "帮我规划3天杭州旅行，预算5000元",
  "max_rounds": 3
}
```

**响应**：SSE 流
```
data: {"type":"start","source":"llm","timestamp":"2024-03-04T10:30:00Z"}

data: {"type":"start","source":"agent","timestamp":"2024-03-04T10:30:00Z"}

data: {"type":"chunk","source":"llm","content":"根据您的需求...","sequence":1,"timestamp":"..."}

data: {"type":"round_start","source":"agent","round":1,"timestamp":"..."}

data: {"type":"step","source":"agent","step_type":"Observe","round":1,"sequence":2,"content":"...","timestamp":"..."}

...

data: {"type":"done","source":"llm","stats":{"llm_calls":1,"tool_calls":0,"duration_ms":2300},"timestamp":"..."}

data: {"type":"done","source":"agent","stats":{"llm_calls":4,"tool_calls":3,"duration_ms":8700},"timestamp":"..."}
```

**关键实现**：
```python
@router.post("/compare")
async def compare_llm_vs_agent(request: CompareRequest):
    async def event_stream():
        # 1. 初始化服务
        llm_service = LLMService(...)
        react_agent = ReActAgent(...)

        # 2. LLM 执行（快速）
        async for event in llm_service.stream(request.message):
            yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"

        # 3. Agent 执行（慢但精准）
        async for event in react_agent.run(request.message, request.max_rounds):
            yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"  # 禁用 Nginx 缓冲
        }
    )
```

#### 6.2.2 工具测试 API

**请求**：
```json
POST /api/tools/get_weather/test
{
  "args": {
    "city": "杭州",
    "date": "2024-03-05"
  }
}
```

**响应**：
```json
{
  "tool": "get_weather",
  "args": {"city": "杭州", "date": "2024-03-05"},
  "result": "{\"city\":\"杭州\",\"temperature\":\"18-24°C\",\"weather\":\"晴\"}",
  "success": true
}
```

#### 6.2.3 配置管理 API

**获取配置**：
```json
GET /api/settings
{
  "llm_api_key": "sk-proj-...***",  // 隐藏部分字符
  "llm_base_url": "https://api.openai.com/v1",
  "llm_model": "gpt-4o-mini",
  "system_prompt": "你是一个智能旅行规划助手...",
  "max_rounds": 3
}
```

**更新配置**：
```json
PUT /api/settings
{
  "llm_api_key": "sk-proj-new-key",
  "llm_model": "gpt-4o",
  "max_rounds": 5
}
```

**测试连接**：
```json
POST /api/settings/test
{
  "success": true,
  "message": "连接成功",
  "model": "gpt-4o-mini"
}
```

---

## 七、配置管理设计

### 7.1 配置文件结构

**位置**：`backend/data/settings.json`

**默认配置**：
```python
DEFAULT_SETTINGS = {
    "llm_api_key": "",
    "llm_base_url": "https://api.openai.com/v1",
    "llm_model": "gpt-4o-mini",
    "system_prompt": "你是一个智能旅行规划助手，使用 ReAct 框架进行决策...",
    "max_rounds": 3
}
```

### 7.2 配置管理器

**复用来源**：rag-code-search 的 `config/manager.py`

```python
def get_settings() -> dict:
    """读取配置，不存在则返回默认值"""
    settings_file = os.path.join(DATA_DIR, "settings.json")
    if os.path.exists(settings_file):
        with open(settings_file, "r", encoding="utf-8") as f:
            return json.load(f)
    return DEFAULT_SETTINGS.copy()

def save_settings(data: dict):
    """保存配置到 JSON 文件"""
    os.makedirs(DATA_DIR, exist_ok=True)
    settings_file = os.path.join(DATA_DIR, "settings.json")
    with open(settings_file, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
```

---

## 八、项目结构

```
agent-demo/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                    # FastAPI 入口（~30行）
│   │   ├── models.py                  # Pydantic 模型定义
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   ├── compare.py             # 对比 API（~60行）
│   │   │   ├── agent.py               # Agent API（~50行）
│   │   │   ├── tools.py               # 工具 API（~40行）
│   │   │   └── settings.py            # 配置 API（~60行）
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── llm_service.py         # LLM 服务（~50行）
│   │   │   ├── react_agent.py         # ReAct 编排器（~200行）
│   │   │   ├── openai_client.py       # OpenAI 客户端（~40行）
│   │   │   └── tool_registry.py       # 工具注册表（~70行）
│   │   ├── tools/
│   │   │   ├── __init__.py
│   │   │   ├── builtin.py             # 内置工具（~120行）
│   │   │   └── mock_data.py           # Mock 数据（~150行）
│   │   └── config/
│   │       ├── __init__.py
│   │       ├── defaults.py            # 默认配置（~20行）
│   │       └── manager.py             # 配置管理（~40行）
│   ├── data/                          # 运行时数据
│   │   └── settings.json
│   ├── requirements.txt
│   └── tests/                         # 单元测试
├── docs/
│   └── plans/
│       └── 2026-03-04-agent-demo-backend-design.md  # 本文档
├── scripts/
│   └── start.sh                       # 启动脚本
└── README.md
```

**预计代码量**：~850 行 Python（不含测试）

---

## 九、依赖与环境

### 9.1 Python 依赖

```txt
# backend/requirements.txt
fastapi>=0.104.0
uvicorn[standard]>=0.24.0
openai>=1.0.0
pydantic>=2.0.0
python-dotenv>=1.0.0
```

### 9.2 环境变量

**推荐使用 `.env` 文件**：

```bash
# backend/.env
OPENAI_API_KEY=sk-proj-your-key-here
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
```

**加载方式**：
```python
from dotenv import load_dotenv
import os

load_dotenv()
api_key = os.getenv("OPENAI_API_KEY")
```

### 9.3 启动命令

```bash
# 开发环境
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 生产环境
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

---

## 十、测试策略

### 10.1 单元测试

**测试覆盖**：
- ✅ 工具注册与执行（`test_tool_registry.py`）
- ✅ Mock 数据完整性（`test_mock_data.py`）
- ✅ SSE 事件格式（`test_sse_events.py`）
- ✅ ReAct 循环逻辑（`test_react_agent.py`）

**示例测试**：
```python
# tests/test_tool_registry.py
import pytest
from app.services.tool_registry import ToolsRegistry
from app.tools.builtin import register_builtin_tools

@pytest.mark.asyncio
async def test_get_weather_tool():
    registry = ToolsRegistry()
    register_builtin_tools(registry)

    result = await registry.execute("get_weather", {"city": "杭州"})
    assert "杭州" in result
    assert "temperature" in result

@pytest.mark.asyncio
async def test_search_transport_no_ticket():
    """测试边界情况：无车票"""
    registry = ToolsRegistry()
    register_builtin_tools(registry)

    result = await registry.execute("search_transport", {
        "from_city": "杭州",
        "to_city": "拉萨"
    })
    assert "error" in result
    assert "暂无车次" in result
```

### 10.2 集成测试

**测试场景**：
1. 完整的对比流程（LLM + Agent）
2. Agent 单独运行（3 轮循环）
3. 工具调用失败恢复
4. 配置更新与持久化

### 10.3 手动验证

```bash
# 1. 健康检查
curl http://localhost:8000/api/health

# 2. 获取工具列表
curl http://localhost:8000/api/tools

# 3. 测试工具
curl -X POST http://localhost:8000/api/tools/get_weather/test \
  -H "Content-Type: application/json" \
  -d '{"args": {"city": "杭州"}}'

# 4. 对比 API（SSE 流）
curl -X POST http://localhost:8000/api/compare \
  -H "Content-Type: application/json" \
  -d '{"message": "帮我规划3天杭州旅行", "max_rounds": 2}'
```

---

## 十一、性能优化

### 11.1 事件粒度分析

**单次完整执行**：
- LLM 侧：1-3 个事件（start + chunks + done）
- Agent 侧：每轮 10-15 个事件
- 3 轮总计：约 30-45 个事件

**网络开销**：
- 每个事件：200-500 字节
- 总数据量：< 20 KB
- **结论**：无需批量发送，当前粒度合理

### 11.2 并发处理

**FastAPI 异步优势**：
- LLM 和 Agent 可并行执行（通过 `async for`）
- 工具调用异步执行（`async def handler`）
- 支持多个客户端同时请求

**性能指标**：
- LLM 响应时间：< 3s
- Agent 完整循环：< 10s
- SSE 事件延迟：< 100ms

### 11.3 缓存策略

**不推荐缓存**：
- 教学演示项目，每次执行结果应实时生成
- LLM 输出具有随机性（temperature > 0）
- 工具调用结果可能变化（如天气数据）

---

## 十二、安全考虑

### 12.1 API Key 保护

1. **环境变量加载**：使用 `.env` 文件，不提交到 Git
2. **配置 API 隐藏**：`GET /api/settings` 返回时隐藏部分字符
3. **HTTPS 传输**：生产环境必须使用 HTTPS

### 12.2 输入验证

1. **Pydantic 模型验证**：所有 API 请求使用 Pydantic 校验
2. **工具参数验证**：依赖 OpenAI SDK 的 JSON Schema 验证
3. **计算工具安全**：`calculate` 使用白名单 + 空 `__builtins__`

### 12.3 CORS 配置

**开发环境**：
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 允许所有来源
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)
```

**生产环境**：
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://your-frontend-domain.com"],  # 限制具体域名
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT"],
    allow_headers=["Content-Type", "Authorization"]
)
```

---

## 十三、风险评估与缓解

### 13.1 高优先级风险

#### Risk 1: SSE 事件乱序

**概率**: Medium | **影响**: High

**缓解措施**：
- 使用全局 `sequence` 字段
- 前端按 `sequence` 排序后渲染
- 单线程生成器确保顺序

**回退方案**：使用 UUID + timestamp 组合排序

#### Risk 2: 工具调用失败导致流程中断

**概率**: Medium | **影响**: Medium

**缓解措施**：
- 工具执行失败不中断流程
- 发送 `error` 事件，标记 `recoverable: true`
- 继续执行后续步骤

**回退方案**：跳过失败的工具调用，在 Verify 步骤中说明

#### Risk 3: LLM API 限流或超时

**概率**: Low | **影响**: High

**缓解措施**：
- 使用 OpenAI SDK 的自动重试机制
- 设置合理的 timeout（30s）
- 发送 `error` 事件通知前端

**回退方案**：降级为 Mock 模式（预设回复）

### 13.2 中优先级风险

#### Risk 4: 统计信息计算不准确

**概率**: Medium | **影响**: Low

**缓解措施**：
- 使用 `tiktoken` 库精确计算 tokens
- 在 `ExecutionStats` 中标注 `tokens_used` 为可选

**回退方案**：不显示 tokens 统计，仅显示调用次数和耗时

---

## 十四、未来扩展

### 14.1 短期扩展（1-2 周）

1. **真实 API 接入**：
   - 接入高德地图 API（真实天气、景点）
   - 接入携程 API（真实酒店、车票）

2. **更多工具**：
   - `get_reviews`：获取景点评价
   - `book_hotel`：模拟酒店预订
   - `create_itinerary`：生成行程表

3. **会话管理**：
   - 保存对话历史
   - 支持多轮对话上下文

### 14.2 中期扩展（1-2 月）

1. **MCP 工具接入**：
   - 支持用户自定义工具
   - 通过 MCP 协议动态加载

2. **多模型对比**：
   - 同时对比 GPT-4o / Claude / DeepSeek
   - 展示不同模型的推理差异

3. **性能监控**：
   - 记录每次执行的性能数据
   - 生成性能分析报告

### 14.3 长期扩展（3+ 月）

1. **多 Agent 协作**：
   - 规划 Agent + 预订 Agent + 导游 Agent
   - 展示 Agent 之间的协作模式

2. **知识库集成**：
   - 接入 RAG 系统
   - 从旅游攻略文档中检索信息

---

## 十五、总结

### 15.1 设计亮点

1. **完整的 SSE 事件设计**：10 种事件类型，支持所有 UI 需求
2. **真实的 ReAct 循环**：严格遵循 Observe → Think → Act → Verify 四步
3. **丰富的边界情况**：展示 Agent 的错误处理能力
4. **高代码复用率**：80%+ 代码复用自验证项目

### 15.2 技术决策总结

| 决策点 | 选择 | 理由 |
|--------|------|------|
| 事件类型数量 | 10 种 | 完整支持 UI 需求，粒度合理 |
| Observe 步骤 | 自动化 | 简化实现，未来可扩展为动态 |
| 工具调用状态 | 三阶段 | 支持"执行中"动画效果 |
| 错误处理 | 独立 error 事件 | 区分业务失败和系统错误 |
| Mock 数据 | 3 城市 + 边界情况 | 演示效果好，展示鲁棒性 |

### 15.3 开发检查清单

- [ ] 实现 SSE 事件定义（`models.py`）
- [ ] 实现 ReAct 编排器（`react_agent.py`）
- [ ] 实现工具注册表（`tool_registry.py`）
- [ ] 实现内置工具（`builtin.py`）
- [ ] 准备 Mock 数据（`mock_data.py`）
- [ ] 实现 API 接口（`compare.py`, `agent.py`, `tools.py`, `settings.py`）
- [ ] 实现配置管理（`config/manager.py`）
- [ ] 编写单元测试（`tests/`）
- [ ] 手动验证所有 API
- [ ] 编写 README 和启动脚本

---

**文档版本**: v1.0
**最后更新**: 2026-03-04
**设计者**: Claude Sonnet 4.6 + reasoning-enhancer
**审核状态**: 待用户批准
