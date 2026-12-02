# ======================================================================
# Landing Website Backend Dockerfile
# ======================================================================

FROM python:3.11-slim@sha256:9534e5a8e315485d4061ed659af0fd78a284c015f9b73661b41d6bab25604534

WORKDIR /app

# 安装运行时依赖
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    ffmpeg \
    fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/*

# 复制依赖文件
COPY requirements.lock .

# 安装锁定版本的预编译 Python 依赖
RUN pip install --no-cache-dir --only-binary=:all: -r requirements.lock \
    && rm -rf /root/.cache /tmp/*

# 复制应用代码
COPY . .

ARG RELEASE_GIT_SHA=unknown
ARG RELEASE_BUILD_DATE=unknown
LABEL org.opencontainers.image.revision=$RELEASE_GIT_SHA
LABEL org.opencontainers.image.created=$RELEASE_BUILD_DATE
LABEL org.opencontainers.image.title="oioption-landing-backend"

# 设置环境变量
ENV PYTHONPATH=/app
ENV PORT=8000
ENV APP_RELEASE_GIT_SHA=$RELEASE_GIT_SHA
ENV APP_RELEASE_BUILD_DATE=$RELEASE_BUILD_DATE

# 暴露端口
EXPOSE 8000

# 启动命令
CMD ["python", "run.py"]
