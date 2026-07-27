"""
测试工具注册表
"""
import pytest
from app.services.tool_registry import ToolsRegistry


@pytest.mark.asyncio
async def test_register_and_execute():
    """测试工具注册和执行"""
    registry = ToolsRegistry()
    
    # 注册测试工具
    async def test_handler(name: str) -> str:
        return f"Hello, {name}!"
    
    registry.register(
        name="greet",
        description="打招呼",
        parameters={
            "type": "object",
            "properties": {
                "name": {"type": "string"}
            },
            "required": ["name"]
        },
        handler=test_handler
    )
    
    # 执行工具
    result = await registry.execute("greet", {"name": "World"})
    assert result == "Hello, World!"


def test_to_openai_tools():
    """测试转换为 OpenAI 工具格式"""
    registry = ToolsRegistry()
    
    async def dummy_handler():
        return "test"
    
    registry.register(
        name="test_tool",
        description="测试工具",
        parameters={"type": "object", "properties": {}},
        handler=dummy_handler
    )
    
    tools = registry.to_openai_tools()
    assert len(tools) == 1
    assert tools[0]["type"] == "function"
    assert tools[0]["function"]["name"] == "test_tool"


def test_list_tools():
    """测试列出所有工具"""
    registry = ToolsRegistry()
    
    async def dummy_handler():
        return "test"
    
    registry.register(
        name="tool1",
        description="工具1",
        parameters={"type": "object", "properties": {}},
        handler=dummy_handler
    )
    
    registry.register(
        name="tool2",
        description="工具2",
        parameters={"type": "object", "properties": {}},
        handler=dummy_handler
    )
    
    tools = registry.list_tools()
    assert len(tools) == 2
    assert tools[0]["name"] == "tool1"
    assert tools[1]["name"] == "tool2"


@pytest.mark.asyncio
async def test_execute_nonexistent_tool():
    """测试执行不存在的工具"""
    registry = ToolsRegistry()
    
    with pytest.raises(ValueError, match="Tool 'nonexistent' not found"):
        await registry.execute("nonexistent", {})
