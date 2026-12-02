#!/usr/bin/env python3
"""
启动 OIOption Landing API 服务
"""
import os
import uvicorn

if __name__ == "__main__":
    # 生产环境禁用 reload，开发环境可通过环境变量启用
    reload = os.getenv("DEBUG", "false").lower() == "true"
    
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=int(os.getenv("PORT", "8000")),
        reload=reload,
        log_level=os.getenv("LOG_LEVEL", "info").lower()
    )

