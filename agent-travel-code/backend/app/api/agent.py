"""
Agent 单独执行接口
"""
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import json
from typing import AsyncIterator

from app.services.react_agent import ReActAgent
from app.services.tool_registry import ToolsRegistry
from app.services.openai_client import get_async_client
from app.tools.builtin import register_builtin_tools
from app.config.manager import get_settings

router = APIRouter()


class AgentRequest(BaseModel):
    message: str
    max_rounds: int = 3
    model: str | None = None  # 可选：前端指定的模型，如果为空则使用系统设置


async def event_stream(agent: ReActAgent, message: str, max_rounds: int) -> AsyncIterator[str]:
    """
    将 Agent 事件流转换为 SSE 格式
    """
    async for event in agent.run(message, max_rounds):
        yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"


@router.post("/agent/run")
async def run_agent(request: AgentRequest):
    """
    单独运行 ReAct Agent
    """
    settings = get_settings()

    # 初始化 OpenAI 客户端
    openai_client = get_async_client(
        api_key=settings.openai_api_key,
        base_url=settings.openai_base_url
    )

    # 初始化工具注册表
    tools_registry = ToolsRegistry()
    register_builtin_tools(tools_registry)

    # 使用前端指定的模型，如果没有则使用系统设置中的模型
    model_name = request.model if request.model else settings.model_name

    # 初始化 ReAct Agent
    react_agent = ReActAgent(
        tools_registry=tools_registry,
        openai_client=openai_client,
        model_name=model_name
    )
    
    return StreamingResponse(
        event_stream(react_agent, request.message, request.max_rounds),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )
