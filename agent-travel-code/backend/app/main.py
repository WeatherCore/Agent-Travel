"""
FastAPI 主应用
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import compare, agent, tools, settings, chat

app = FastAPI(
    title="Agent Demo API",
    description="LLM vs Agent 对比演示后端",
    version="1.0.0"
)

# CORS 配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 生产环境应限制具体域名
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(compare.router, prefix="/api", tags=["compare"])
app.include_router(agent.router, prefix="/api", tags=["agent"])
app.include_router(chat.router, prefix="/api", tags=["chat"])
app.include_router(tools.router, prefix="/api", tags=["tools"])
app.include_router(settings.router, prefix="/api", tags=["settings"])


@app.get("/")
async def root():
    """
    健康检查
    """
    return {
        "status": "ok",
        "message": "Agent Demo API is running",
        "version": "1.0.0"
    }


@app.get("/health")
async def health_check():
    """
    健康检查端点
    """
    return {"status": "healthy"}
