"""
配置管理接口
"""
from fastapi import APIRouter
from pydantic import BaseModel

from app.config.manager import get_settings, save_settings
from app.config.defaults import Settings

router = APIRouter()
SECRET_FIELDS = ("openai_api_key", "amap_api_key", "tavily_api_key")


def mask_secret(value: str) -> str:
    """掩码敏感字段，避免明文返回"""
    if not value:
        return ""
    if len(value) <= 8:
        return "*" * len(value)
    return f"{value[:4]}{'*' * (len(value) - 8)}{value[-4:]}"


class SettingsUpdate(BaseModel):
    openai_api_key: str | None = None
    openai_base_url: str | None = None
    model_name: str | None = None
    max_rounds: int | None = None


@router.get("/settings")
async def get_current_settings() -> dict:
    """
    获取当前配置
    """
    settings = get_settings()
    payload = settings.model_dump()
    for field in SECRET_FIELDS:
        payload[field] = mask_secret(payload.get(field, ""))
    return payload


@router.post("/settings")
async def update_settings(update: SettingsUpdate) -> dict:
    """
    更新配置
    """
    settings = get_settings()
    
    if update.openai_api_key is not None and update.openai_api_key != mask_secret(settings.openai_api_key):
        settings.openai_api_key = update.openai_api_key
    if update.openai_base_url is not None:
        settings.openai_base_url = update.openai_base_url
    if update.model_name is not None:
        settings.model_name = update.model_name
    if update.max_rounds is not None:
        settings.max_rounds = update.max_rounds
    
    save_settings(settings)
    
    return {"message": "Settings updated successfully"}
