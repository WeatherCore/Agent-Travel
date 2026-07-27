#!/bin/bash

# Agent Demo 后端启动脚本

echo "🚀 启动 Agent Demo 后端服务..."

# 检查 .env 文件
if [ ! -f .env ]; then
    echo "⚠️  未找到 .env 文件，从 .env.example 复制..."
    cp .env.example .env
    echo "✅ 已创建 .env 文件，请编辑并填入你的 API Key"
    exit 1
fi

# 检查虚拟环境
if [ ! -d "venv" ]; then
    echo "📦 创建虚拟环境..."
    python3 -m venv venv
fi

# 激活虚拟环境
echo "🔧 激活虚拟环境..."
source venv/bin/activate

# 安装依赖
echo "📥 安装依赖..."
pip install -r requirements.txt

# 启动服务
echo "✨ 启动 FastAPI 服务..."
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
