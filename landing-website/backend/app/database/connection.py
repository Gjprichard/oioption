"""
数据库连接管理
"""
from __future__ import annotations

from pathlib import Path
from shutil import copy2

from sqlalchemy import inspect, text
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from app.config import settings


def _sqlite_db_path() -> Path | None:
    """返回 SQLite 文件路径；非 SQLite 配置时返回 None。"""
    database_url = str(settings.DATABASE_URL)
    if not database_url.startswith("sqlite"):
        return None

    database = make_url(database_url).database
    if not database:
        return None

    return Path(database)


def _ensure_sqlite_database_file():
    """在容器切换到 /data 持久化目录后，自动迁移旧版 landing.db。"""
    db_path = _sqlite_db_path()
    if db_path is None or db_path.exists():
        return

    db_path.parent.mkdir(parents=True, exist_ok=True)

    for candidate in (Path("/app/landing.db"), Path(__file__).resolve().parents[2] / "landing.db"):
        if candidate == db_path or not candidate.exists():
            continue
        copy2(candidate, db_path)
        print(f"ℹ️ 已迁移旧版 SQLite 数据库: {candidate} -> {db_path}")
        return


_ensure_sqlite_database_file()


# 创建异步引擎
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG,
    future=True
)

# 创建异步会话工厂
async_session_maker = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False
)


class Base(DeclarativeBase):
    """基础模型类"""
    pass


async def get_db():
    """获取数据库会话"""
    async with async_session_maker() as session:
        try:
            yield session
        finally:
            await session.close()


async def init_db():
    """初始化数据库"""
    _ensure_sqlite_database_file()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await ensure_sqlite_compatibility(conn)
        await ensure_onchain_whale_compatibility(conn)


async def close_db():
    """关闭数据库连接"""
    await engine.dispose()



async def ensure_sqlite_compatibility(conn):
    """No migrations are required for a fresh public database."""
    return

async def ensure_onchain_whale_compatibility(conn):
    return

async def ping_db():
    async with engine.connect() as conn:
        await conn.execute(text("SELECT 1"))
