import pytest

from app.services.tavily_client import TavilyClient


@pytest.mark.asyncio
async def test_search_success():
    client = TavilyClient(api_key="test-key")

    async def fake_post(path: str, payload: dict):
        assert path == "/search"
        assert "杭州到北京" in payload["query"]
        return {
            "results": [
                {
                    "title": "高铁出行信息",
                    "url": "https://example.com/train",
                    "content": "杭州到北京高铁约4.5小时",
                    "score": 0.91
                }
            ]
        }

    client._post = fake_post  # type: ignore[method-assign]
    result = await client.search("杭州到北京 交通方式")
    assert len(result) == 1
    assert result[0]["title"] == "高铁出行信息"
