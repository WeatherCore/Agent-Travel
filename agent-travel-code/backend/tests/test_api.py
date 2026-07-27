"""
测试 API 接口
"""
import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock
from app.main import app

client = TestClient(app)


def test_root_endpoint():
    """测试根路径"""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "version" in data


def test_health_check():
    """测试健康检查"""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_list_tools():
    """测试工具列表接口"""
    response = client.get("/api/tools/list")
    assert response.status_code == 200
    tools = response.json()
    assert isinstance(tools, list)
    assert len(tools) == 5  # 5 个内置工具
    
    tool_names = [tool["name"] for tool in tools]
    assert "get_weather" in tool_names
    assert "search_attractions" in tool_names
    assert "search_hotels" in tool_names
    assert "search_transport" in tool_names
    assert "calculate" in tool_names


def test_get_tool_info():
    """测试获取工具详情"""
    response = client.get("/api/tools/get_weather")
    assert response.status_code == 200
    tool = response.json()
    assert tool["name"] == "get_weather"
    assert "description" in tool
    assert "parameters" in tool


def test_get_nonexistent_tool():
    """测试获取不存在的工具"""
    response = client.get("/api/tools/nonexistent")
    assert response.status_code == 404
    data = response.json()
    assert "detail" in data


def test_test_tool_success():
    """测试工具执行成功"""
    response = client.post(
        "/api/tools/calculate/test",
        json={"args": {"expression": "2+2"}}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["ok"] is True
    assert data["tool_name"] == "calculate"
    assert "result" in data
    assert data["error"] is None
    assert isinstance(data["duration_ms"], int)


def test_test_tool_not_found():
    """测试工具不存在"""
    response = client.post(
        "/api/tools/nonexistent/test",
        json={"args": {}}
    )
    assert response.status_code == 404
    data = response.json()
    assert "detail" in data


def test_test_tool_bad_args():
    """测试参数错误"""
    response = client.post(
        "/api/tools/get_weather/test",
        json={"args": {}}
    )
    assert response.status_code == 400
    data = response.json()
    assert data["ok"] is False
    assert data["tool_name"] == "get_weather"
    assert data["error"] is not None


@patch("app.api.settings.get_settings")
def test_get_settings(mock_get_settings):
    """测试获取配置"""
    from app.config.defaults import Settings
    mock_settings = Settings(
        openai_api_key="test_key_123456",
        openai_base_url="https://api.openai.com/v1",
        model_name="gpt-4o-mini",
        amap_api_key="amap_abcdefg",
        tavily_api_key="tvly_abcdefg"
    )
    mock_get_settings.return_value = mock_settings
    
    response = client.get("/api/settings")
    assert response.status_code == 200
    data = response.json()
    assert data["openai_api_key"] != "test_key_123456"
    assert data["openai_api_key"].startswith("test")
    assert "*" in data["openai_api_key"]
    assert data["amap_api_key"] != "amap_abcdefg"
    assert data["tavily_api_key"] != "tvly_abcdefg"


@patch("app.api.settings.save_settings")
@patch("app.api.settings.get_settings")
def test_update_settings(mock_get_settings, mock_save_settings):
    """测试更新配置"""
    mock_settings = MagicMock()
    mock_settings.openai_api_key = "old_key"
    mock_settings.model_name = "gpt-4o-mini"
    mock_get_settings.return_value = mock_settings

    response = client.post(
        "/api/settings",
        json={"openai_api_key": "new_key"}
    )
    assert response.status_code == 200
    assert response.json()["message"] == "Settings updated successfully"
    mock_save_settings.assert_called_once()


@patch("app.api.settings.save_settings")
@patch("app.api.settings.get_settings")
def test_update_settings_keep_masked_secret(mock_get_settings, mock_save_settings):
    """测试提交掩码值时保留原始密钥"""
    from app.config.defaults import Settings
    from app.api.settings import mask_secret

    original_key = "sk-very-secret-key-123456"
    settings = Settings(
        openai_api_key=original_key,
        openai_base_url="https://api.openai.com/v1",
        model_name="gpt-4o-mini",
    )
    mock_get_settings.return_value = settings

    response = client.post(
        "/api/settings",
        json={"openai_api_key": mask_secret(original_key)}
    )

    assert response.status_code == 200
    assert settings.openai_api_key == original_key
    mock_save_settings.assert_called_once()
