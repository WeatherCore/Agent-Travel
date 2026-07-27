"""
测试内置工具
"""
import pytest
import json
from types import SimpleNamespace

from app.services.exceptions import ExternalAPIError
from app.tools.builtin import (
    get_weather_handler,
    search_attractions_handler,
    search_hotels_handler,
    search_transport_handler,
    calculate_handler
)


@pytest.fixture
def fake_settings():
    return SimpleNamespace(
        amap_api_key="amap-key",
        tavily_api_key="tavily-key",
        http_timeout_seconds=10,
        tavily_max_results=5
    )


@pytest.mark.asyncio
async def test_get_weather(monkeypatch, fake_settings):
    """测试天气查询工具"""
    monkeypatch.setattr("app.tools.builtin.get_settings", lambda: fake_settings)

    async def fake_weather(self, city: str, date: str = None):
        return {
            "city": city,
            "date": date or "今天",
            "temperature": "28",
            "weather": "晴",
            "humidity": "55",
            "wind_direction": "东南",
            "wind_power": "3"
        }

    monkeypatch.setattr("app.tools.builtin.AMapClient.get_weather", fake_weather)
    result = await get_weather_handler(city="杭州")
    data = json.loads(result)
    
    assert "city" in data
    assert data["city"] == "杭州"
    assert "temperature" in data
    assert "weather" in data
    assert data["source"] == "amap"


@pytest.mark.asyncio
async def test_get_weather_unknown_city(monkeypatch, fake_settings):
    """测试查询未知城市天气"""
    monkeypatch.setattr("app.tools.builtin.get_settings", lambda: fake_settings)

    async def fake_weather(self, city: str, date: str = None):
        raise ExternalAPIError(f"未找到城市: {city}")

    monkeypatch.setattr("app.tools.builtin.AMapClient.get_weather", fake_weather)
    result = await get_weather_handler(city="火星")
    data = json.loads(result)
    
    assert "error" in data


@pytest.mark.asyncio
async def test_search_attractions(monkeypatch, fake_settings):
    """测试景点搜索工具"""
    monkeypatch.setattr("app.tools.builtin.get_settings", lambda: fake_settings)

    async def fake_search(self, city: str, limit: int = 10):
        return [
            {"id": "1", "name": "西湖", "address": "杭州", "location": "120,30", "type": "景点", "price": 0},
            {"id": "2", "name": "灵隐寺", "address": "杭州", "location": "120,30", "type": "景点", "price": 45}
        ]

    monkeypatch.setattr("app.tools.builtin.AMapClient.search_attractions", fake_search)
    result = await search_attractions_handler(city="杭州")
    data = json.loads(result)
    
    assert "city" in data
    assert "attractions" in data
    assert len(data["attractions"]) > 0
    assert data["source"] == "amap"


@pytest.mark.asyncio
async def test_search_attractions_with_budget(monkeypatch, fake_settings):
    """测试带预算的景点搜索"""
    monkeypatch.setattr("app.tools.builtin.get_settings", lambda: fake_settings)

    async def fake_search(self, city: str, limit: int = 10):
        return [
            {"id": "1", "name": "西湖", "price": 0},
            {"id": "2", "name": "收费景点", "price": 120},
            {"id": "3", "name": "价格未知景点", "price": None}
        ]

    monkeypatch.setattr("app.tools.builtin.AMapClient.search_attractions", fake_search)
    result = await search_attractions_handler(city="杭州", budget=50)
    data = json.loads(result)
    
    assert "attractions" in data
    # 验证预算过滤生效（价格未知允许保留）
    for attraction in data["attractions"]:
        if attraction.get("price") is not None:
            assert attraction["price"] <= 50


@pytest.mark.asyncio
async def test_search_hotels():
    """测试酒店搜索工具"""
    result = await search_hotels_handler(city="北京")
    data = json.loads(result)
    
    assert "city" in data
    assert "hotels" in data
    assert len(data["hotels"]) > 0


@pytest.mark.asyncio
async def test_search_hotels_with_price_limit():
    """测试带价格限制的酒店搜索"""
    result = await search_hotels_handler(city="北京", price_max=500)
    data = json.loads(result)
    
    assert "hotels" in data
    for hotel in data["hotels"]:
        assert hotel["price_per_night"] <= 500


@pytest.mark.asyncio
async def test_search_transport(monkeypatch, fake_settings):
    """测试交通查询工具"""
    monkeypatch.setattr("app.tools.builtin.get_settings", lambda: fake_settings)

    async def fake_plan(self, from_city: str, to_city: str):
        return {
            "mode": "driving",
            "distance_m": 1000000,
            "duration_s": 36000,
            "source": "amap"
        }

    async def fake_search(self, query: str):
        return [
            {"title": "高铁", "url": "https://example.com", "content": "约4.5小时", "score": 0.9, "source": "tavily"}
        ]

    monkeypatch.setattr("app.tools.builtin.AMapClient.plan_driving", fake_plan)
    monkeypatch.setattr("app.tools.builtin.TavilyClient.search", fake_search)
    result = await search_transport_handler(from_city="杭州", to_city="北京")
    data = json.loads(result)
    
    assert "from" in data
    assert "to" in data
    assert "options" in data
    assert len(data["options"]) >= 1


@pytest.mark.asyncio
async def test_search_transport_no_route(monkeypatch):
    """测试查询不存在的路线"""
    empty_settings = SimpleNamespace(
        amap_api_key="",
        tavily_api_key="",
        http_timeout_seconds=10,
        tavily_max_results=5
    )
    monkeypatch.setattr("app.tools.builtin.get_settings", lambda: empty_settings)
    result = await search_transport_handler(from_city="杭州", to_city="拉萨")
    data = json.loads(result)
    
    assert "error" in data


@pytest.mark.asyncio
async def test_calculate():
    """测试计算工具"""
    result = await calculate_handler(expression="2 + 3 * 4")
    data = json.loads(result)
    
    assert "result" in data
    assert data["result"] == 14


@pytest.mark.asyncio
async def test_calculate_with_parentheses():
    """测试带括号的计算"""
    result = await calculate_handler(expression="(2 + 3) * 4")
    data = json.loads(result)
    
    assert data["result"] == 20


@pytest.mark.asyncio
async def test_calculate_invalid_expression():
    """测试非法表达式"""
    result = await calculate_handler(expression="import os")
    data = json.loads(result)
    
    assert "error" in data


@pytest.mark.asyncio
async def test_calculate_division():
    """测试除法计算"""
    result = await calculate_handler(expression="10 / 2")
    data = json.loads(result)
    
    assert data["result"] == 5.0
