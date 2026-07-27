"""
高德地图 API 客户端
"""
from typing import Any, Dict, List

import httpx

from app.services.exceptions import ExternalAPIError, ExternalAPITimeout


class AMapClient:
    BASE_URL = "https://restapi.amap.com"

    def __init__(self, api_key: str, timeout: int = 10):
        self.api_key = api_key
        self.timeout = timeout

    async def _get(self, path: str, params: Dict[str, Any]) -> Dict[str, Any]:
        query = {"key": self.api_key, **params}
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(f"{self.BASE_URL}{path}", params=query)
                response.raise_for_status()
                data = response.json()
        except httpx.TimeoutException as exc:
            raise ExternalAPITimeout("高德 API 请求超时") from exc
        except httpx.HTTPError as exc:
            raise ExternalAPIError(f"高德 API 请求失败: {exc}") from exc

        if str(data.get("status", "0")) != "1":
            info = data.get("info") or "高德 API 返回错误"
            raise ExternalAPIError(str(info))

        return data

    async def geocode_city(self, city: str) -> Dict[str, str]:
        data = await self._get("/v3/geocode/geo", {"address": city})
        geocodes = data.get("geocodes") or []
        if not geocodes:
            raise ExternalAPIError(f"未找到城市: {city}")

        first = geocodes[0]
        return {
            "city": first.get("city") or city,
            "adcode": first.get("adcode") or "",
            "location": first.get("location") or ""
        }

    async def get_weather(self, city: str, date: str | None = None) -> Dict[str, Any]:
        geo = await self.geocode_city(city)
        data = await self._get(
            "/v3/weather/weatherInfo",
            {
                "city": geo["adcode"],
                "extensions": "all" if date else "base"
            }
        )

        lives = data.get("lives") or []
        if lives:
            live = lives[0]
            return {
                "city": live.get("city") or geo["city"],
                "date": date or "今天",
                "temperature": live.get("temperature"),
                "weather": live.get("weather"),
                "humidity": live.get("humidity"),
                "wind_direction": live.get("winddirection"),
                "wind_power": live.get("windpower")
            }

        forecasts = data.get("forecasts") or []
        casts = forecasts[0].get("casts", []) if forecasts else []
        if casts:
            cast = next((item for item in casts if date and item.get("date") == date), casts[0])
            return {
                "city": cast.get("city") or geo["city"],
                "date": cast.get("date") or (date or "今天"),
                "temperature": f"{cast.get('nighttemp', '-')}-{cast.get('daytemp', '-')}",
                "weather": f"{cast.get('dayweather', '')}/{cast.get('nightweather', '')}",
                "humidity": None,
                "wind_direction": cast.get("daywind"),
                "wind_power": cast.get("daypower")
            }

        raise ExternalAPIError("天气接口返回为空")

    async def search_attractions(self, city: str, limit: int = 10) -> List[Dict[str, Any]]:
        data = await self._get(
            "/v3/place/text",
            {
                "keywords": "景点",
                "city": city,
                "citylimit": "true",
                "offset": min(limit, 20),
                "page": 1
            }
        )

        pois = data.get("pois") or []
        return [
            {
                "id": poi.get("id"),
                "name": poi.get("name"),
                "address": poi.get("address"),
                "location": poi.get("location"),
                "type": poi.get("type"),
                "price": None
            }
            for poi in pois
        ]

    async def plan_driving(self, from_city: str, to_city: str) -> Dict[str, Any]:
        origin_geo = await self.geocode_city(from_city)
        dest_geo = await self.geocode_city(to_city)
        data = await self._get(
            "/v3/direction/driving",
            {
                "origin": origin_geo["location"],
                "destination": dest_geo["location"],
                "strategy": 0
            }
        )

        route = data.get("route") or {}
        paths = route.get("paths") or []
        if not paths:
            raise ExternalAPIError("未找到可用驾车路径")

        first = paths[0]
        return {
            "mode": "driving",
            "distance_m": int(first.get("distance", 0)),
            "duration_s": int(first.get("duration", 0)),
            "origin": origin_geo["city"],
            "destination": dest_geo["city"],
            "source": "amap"
        }
