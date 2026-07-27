import pytest

from app.services.amap_client import AMapClient


@pytest.mark.asyncio
async def test_geocode_city_success():
    client = AMapClient(api_key="test-key")

    async def fake_get(path: str, params: dict):
        assert path == "/v3/geocode/geo"
        assert params["address"] == "杭州"
        return {
            "status": "1",
            "geocodes": [
                {
                    "adcode": "330100",
                    "location": "120.153576,30.287459",
                    "city": "杭州市"
                }
            ]
        }

    client._get = fake_get  # type: ignore[method-assign]
    result = await client.geocode_city("杭州")
    assert result["adcode"] == "330100"
    assert result["location"] == "120.153576,30.287459"


@pytest.mark.asyncio
async def test_get_weather_success():
    client = AMapClient(api_key="test-key")

    async def fake_geocode_city(city: str):
        return {"adcode": "330100", "city": "杭州市", "location": "120.1,30.2"}

    async def fake_get(path: str, params: dict):
        assert path == "/v3/weather/weatherInfo"
        return {
            "status": "1",
            "lives": [
                {
                    "city": "杭州市",
                    "weather": "晴",
                    "temperature": "28",
                    "humidity": "55",
                    "winddirection": "东南",
                    "windpower": "3"
                }
            ]
        }

    client.geocode_city = fake_geocode_city  # type: ignore[method-assign]
    client._get = fake_get  # type: ignore[method-assign]
    result = await client.get_weather("杭州")
    assert result["city"] == "杭州市"
    assert result["weather"] == "晴"
    assert result["temperature"] == "28"


@pytest.mark.asyncio
async def test_search_attractions_success():
    client = AMapClient(api_key="test-key")

    async def fake_get(path: str, params: dict):
        assert path == "/v3/place/text"
        return {
            "status": "1",
            "pois": [
                {
                    "id": "B001",
                    "name": "西湖风景区",
                    "address": "西湖区",
                    "location": "120.12,30.23",
                    "type": "风景名胜"
                }
            ]
        }

    client._get = fake_get  # type: ignore[method-assign]
    result = await client.search_attractions("杭州")
    assert len(result) == 1
    assert result[0]["name"] == "西湖风景区"
