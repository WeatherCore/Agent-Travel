"""
工具管理接口
"""
import json
import time
from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from typing import List, Dict, Any

from app.models import ToolTestRequest
from app.services.tool_registry import ToolsRegistry
from app.tools.builtin import register_builtin_tools

router = APIRouter()


@router.get("/tools/list")
async def list_tools() -> List[Dict[str, Any]]:
    """
    获取所有可用工具列表
    """
    tools_registry = ToolsRegistry()
    register_builtin_tools(tools_registry)
    
    return tools_registry.list_tools()


@router.get("/tools/{tool_name}")
async def get_tool_info(tool_name: str) -> Dict[str, Any]:
    """
    获取指定工具的详细信息
    """
    tools_registry = ToolsRegistry()
    register_builtin_tools(tools_registry)
    
    tools = tools_registry.list_tools()
    for tool in tools:
        if tool["name"] == tool_name:
            return tool

    raise HTTPException(status_code=404, detail=f"Tool '{tool_name}' not found")


@router.post("/tools/{tool_name}/test")
async def test_tool(tool_name: str, request: ToolTestRequest) -> Dict[str, Any]:
    """
    执行单个工具测试调用
    """
    tools_registry = ToolsRegistry()
    register_builtin_tools(tools_registry)

    if tool_name not in tools_registry.tool_names:
        raise HTTPException(status_code=404, detail=f"Tool '{tool_name}' not found")

    start = time.time()
    result = await tools_registry.execute(tool_name, request.args)
    duration_ms = int((time.time() - start) * 1000)

    parsed_result: Any = result
    error: str | None = None

    try:
        parsed = json.loads(result)
        parsed_result = parsed
        if isinstance(parsed, dict) and parsed.get("error"):
            error = str(parsed["error"])
    except (json.JSONDecodeError, TypeError):
        parsed_result = result

    response = {
        "ok": error is None,
        "tool_name": tool_name,
        "result": parsed_result,
        "error": error,
        "duration_ms": duration_ms
    }

    if error is not None:
        return JSONResponse(status_code=400, content=response)

    return response
