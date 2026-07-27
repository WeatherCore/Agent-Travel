"""
对比接口：LLM vs Agent 并行执行
"""
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import asyncio
import json
from typing import AsyncIterator

from app.services.llm_service import LLMService
from app.services.react_agent import ReActAgent
from app.services.tool_registry import ToolsRegistry
from app.services.openai_client import get_async_client
from app.tools.builtin import register_builtin_tools
from app.config.manager import get_settings

router = APIRouter()


class CompareRequest(BaseModel):
    message: str
    max_rounds: int = 3


async def merge_streams(
    llm_stream: AsyncIterator,
    agent_stream: AsyncIterator
) -> AsyncIterator[str]:
    """
    合并两个流，为每个事件添加 source 标识
    """
    async def consume_stream(stream, source):
        async for event in stream:
            event["source"] = source
            yield event

    llm_gen = consume_stream(llm_stream, "llm")
    agent_gen = consume_stream(agent_stream, "agent")

    # 使用 asyncio.gather 并行消费两个流
    tasks = [
        asyncio.create_task(anext(llm_gen, None)),
        asyncio.create_task(anext(agent_gen, None))
    ]

    while tasks:
        done, pending = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
        
        for task in done:
            event = task.result()
            if event is not None:
                yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
                # 继续消费该流
                if event["source"] == "llm":
                    tasks.append(asyncio.create_task(anext(llm_gen, None)))
                else:
                    tasks.append(asyncio.create_task(anext(agent_gen, None)))
            
        tasks = list(pending)


@router.post("/compare")
async def compare_execution(request: CompareRequest):
    """
    并行执行 LLM 和 Agent，返回 SSE 流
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
    
    # 初始化 LLM 服务
    llm_service = LLMService(
        openai_client=openai_client,
        model_name=settings.model_name
    )
    
    # 初始化 ReAct Agent
    react_agent = ReActAgent(
        tools_registry=tools_registry,
        openai_client=openai_client,
        model_name=settings.model_name
    )
    
    # 创建两个流
    llm_stream = llm_service.stream(
        user_message=request.message,
        system_prompt="你是一个旅行规划助手。请根据用户需求提供建议。"
    )
    
    agent_stream = react_agent.run(
        user_message=request.message,
        max_rounds=request.max_rounds
    )
    
    # 合并流并返回
    return StreamingResponse(
        merge_streams(llm_stream, agent_stream),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )
