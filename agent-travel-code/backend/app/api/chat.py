"""
统一对话接口：支持 LLM 和 Agent 模式切换
"""
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Dict, Literal, AsyncIterator
import json

from app.services.llm_service import LLMService
from app.services.react_agent import ReActAgent
from app.services.tool_registry import ToolsRegistry
from app.services.openai_client import get_async_client
from app.tools.builtin import register_builtin_tools
from app.config.manager import get_settings

router = APIRouter()


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    message: str
    mode: Literal["llm", "agent"] = "agent"
    history: List[ChatMessage] = []
    max_rounds: int = 3


async def format_sse_stream(stream: AsyncIterator[Dict]) -> AsyncIterator[str]:
    """
    将事件字典格式化为 SSE 格式字符串
    """
    async for event in stream:
        yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"


@router.post("/chat")
async def chat(request: ChatRequest):
    """
    统一对话端点

    Args:
        message: 用户消息
        mode: 对话模式 ('llm' | 'agent')
        history: 对话历史（只包含 role 和 content）
        max_rounds: Agent 模式的最大推理轮次

    Returns:
        SSE 流式响应
    """
    settings = get_settings()

    # 初始化 OpenAI 客户端
    openai_client = get_async_client(
        api_key=settings.openai_api_key,
        base_url=settings.openai_base_url
    )

    if request.mode == "llm":
        # LLM 模式：原生对话
        llm_service = LLMService(
            openai_client=openai_client,
            model_name=settings.model_name
        )

        # 构建完整消息历史
        messages = [
            {"role": "system", "content": "你是一个旅行规划助手。请根据用户需求提供建议。"}
        ]

        # 添加历史消息
        for msg in request.history:
            messages.append({"role": msg.role, "content": msg.content})

        # 添加当前用户消息
        messages.append({"role": "user", "content": request.message})

        return StreamingResponse(
            format_sse_stream(llm_service.stream_with_history(messages)),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no"
            }
        )

    else:
        # Agent 模式：ReAct 推理
        tools_registry = ToolsRegistry()
        register_builtin_tools(tools_registry)

        react_agent = ReActAgent(
            tools_registry=tools_registry,
            openai_client=openai_client,
            model_name=settings.model_name
        )

        return StreamingResponse(
            format_sse_stream(react_agent.run(
                user_message=request.message,
                max_rounds=request.max_rounds
            )),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no"
            }
        )
