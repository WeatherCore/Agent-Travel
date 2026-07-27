"""
内置工具实现
注册 5 个内置工具：get_weather, search_attractions, search_hotels, search_transport, calculate
"""
from app.config.manager import get_settings
from app.services.amap_client import AMapClient
from app.services.tavily_client import TavilyClient
from app.services.exceptions import ExternalAPIError
from app.services.tool_registry import ToolsRegistry
from app.tools.mock_data import HOTELS
import json


async def get_weather_handler(city: str, date: str = None) -> str:
    """查询城市天气"""
    settings = get_settings()
    if not settings.amap_api_key:
        return json.dumps({"error": "未配置 AMAP_API_KEY，无法查询实时天气"}, ensure_ascii=False)

    client = AMapClient(settings.amap_api_key, timeout=settings.http_timeout_seconds)
    try:
        weather = await client.get_weather(city=city, date=date)
    except ExternalAPIError as e:
        return json.dumps({"error": str(e)}, ensure_ascii=False)

    desc = weather.get("weather", "")
    suitable = not any(k in desc for k in ["雨", "雪", "雷", "台风"])
    return json.dumps({
        "city": weather.get("city", city),
        "date": weather.get("date", date or "今天"),
        "temperature": weather.get("temperature"),
        "weather": weather.get("weather"),
        "humidity": weather.get("humidity"),
        "wind_direction": weather.get("wind_direction"),
        "wind_power": weather.get("wind_power"),
        "suitable_for_travel": suitable,
        "source": "amap"
    }, ensure_ascii=False)


async def search_attractions_handler(city: str, budget: int = None) -> str:
    """搜索城市景点"""
    settings = get_settings()
    if not settings.amap_api_key:
        return json.dumps({"error": "未配置 AMAP_API_KEY，无法查询实时景点数据"}, ensure_ascii=False)

    client = AMapClient(settings.amap_api_key, timeout=settings.http_timeout_seconds)
    try:
        attractions = await client.search_attractions(city=city, limit=10)
    except ExternalAPIError as e:
        return json.dumps({"error": str(e)}, ensure_ascii=False)

    if budget is not None:
        attractions = [
            a for a in attractions
            if a.get("price") is None or (isinstance(a.get("price"), (int, float)) and a["price"] <= budget)
        ]

    if not attractions:
        return json.dumps({"error": "未找到符合条件的景点"}, ensure_ascii=False)

    return json.dumps({
        "city": city,
        "count": len(attractions),
        "attractions": attractions[:5],  # 最多返回 5 个
        "source": "amap"
    }, ensure_ascii=False)


async def search_hotels_handler(city: str, price_max: int = None) -> str:
    """搜索酒店"""
    hotels = HOTELS.get(city, [])

    if price_max is not None:
        hotels = [h for h in hotels if h["price_per_night"] <= price_max]

    if not hotels:
        return json.dumps({"error": f"未找到符合价格的酒店"}, ensure_ascii=False)

    return json.dumps({
        "city": city,
        "count": len(hotels),
        "hotels": hotels[:3]  # 最多返回 3 个
    }, ensure_ascii=False)


async def search_transport_handler(from_city: str, to_city: str) -> str:
    """查询交通方式"""
    settings = get_settings()
    options = []
    warnings = []

    if settings.amap_api_key:
        amap_client = AMapClient(settings.amap_api_key, timeout=settings.http_timeout_seconds)
        try:
            driving = await amap_client.plan_driving(from_city=from_city, to_city=to_city)
            options.append(driving)
        except ExternalAPIError as e:
            warnings.append(f"高德路径规划失败: {e}")
    else:
        warnings.append("未配置 AMAP_API_KEY")

    if settings.tavily_api_key:
        tavily_client = TavilyClient(
            settings.tavily_api_key,
            timeout=settings.http_timeout_seconds,
            max_results=settings.tavily_max_results
        )
        try:
            web_results = await tavily_client.search(f"{from_city} 到 {to_city} 高铁 飞机 交通方式 时长 票价")
            for item in web_results[:3]:
                options.append({
                    "mode": "web_reference",
                    "title": item.get("title"),
                    "content": item.get("content"),
                    "url": item.get("url"),
                    "score": item.get("score"),
                    "source": "tavily"
                })
        except ExternalAPIError as e:
            warnings.append(f"Tavily 搜索失败: {e}")
    else:
        warnings.append("未配置 TAVILY_API_KEY")

    if not options:
        return json.dumps({
            "error": f"暂无 {from_city} 到 {to_city} 的可用交通信息",
            "warnings": warnings
        }, ensure_ascii=False)

    return json.dumps({
        "from": from_city,
        "to": to_city,
        "options": options,
        "warnings": warnings
    }, ensure_ascii=False)


async def calculate_handler(expression: str) -> str:
    """安全的数学计算"""
    # 仅允许数字、运算符、括号
    allowed_chars = set("0123456789+-*/()., ")
    if not all(c in allowed_chars for c in expression):
        return json.dumps({"error": "表达式包含非法字符"}, ensure_ascii=False)

    try:
        result = eval(expression, {"__builtins__": {}}, {})
        return json.dumps({"expression": expression, "result": result}, ensure_ascii=False)
    except Exception as e:
        return json.dumps({"error": f"计算失败: {str(e)}"}, ensure_ascii=False)


def register_builtin_tools(registry: ToolsRegistry):
    """注册所有内置工具"""

    registry.register(
        name="get_weather",
        description="查询指定城市的天气情况",
        parameters={
            "type": "object",
            "properties": {
                "city": {"type": "string", "description": "城市名称"},
                "date": {"type": "string", "description": "日期（可选）"}
            },
            "required": ["city"]
        },
        handler=get_weather_handler
    )

    registry.register(
        name="search_attractions",
        description="搜索城市景点，可按预算筛选",
        parameters={
            "type": "object",
            "properties": {
                "city": {"type": "string", "description": "城市名称"},
                "budget": {"type": "integer", "description": "预算上限（可选）"}
            },
            "required": ["city"]
        },
        handler=search_attractions_handler
    )

    registry.register(
        name="search_hotels",
        description="搜索城市酒店，可按价格筛选",
        parameters={
            "type": "object",
            "properties": {
                "city": {"type": "string", "description": "城市名称"},
                "price_max": {"type": "integer", "description": "每晚最高价格（可选）"}
            },
            "required": ["city"]
        },
        handler=search_hotels_handler
    )

    registry.register(
        name="search_transport",
        description="查询两个城市之间的交通方式",
        parameters={
            "type": "object",
            "properties": {
                "from_city": {"type": "string", "description": "出发城市"},
                "to_city": {"type": "string", "description": "目的地城市"}
            },
            "required": ["from_city", "to_city"]
        },
        handler=search_transport_handler
    )

    registry.register(
        name="calculate",
        description="执行数学计算（支持加减乘除、括号）",
        parameters={
            "type": "object",
            "properties": {
                "expression": {"type": "string", "description": "数学表达式，如 '258*3+45'"}
            },
            "required": ["expression"]
        },
        handler=calculate_handler
    )
