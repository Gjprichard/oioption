"""Public community edition database models."""
from datetime import datetime
from decimal import Decimal
from sqlalchemy import Column, Integer, String, DateTime, Boolean, Text, Numeric, UniqueConstraint, Index
from app.database.connection import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    password_hash = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    last_login = Column(DateTime, nullable=True)

class EquityMarketSnapshot(Base):
    __tablename__ = "equity_market_snapshots"
    id = Column(Integer, primary_key=True, index=True)
    snapshot_key = Column(String(80), unique=True, nullable=False, index=True)
    status = Column(String(20), nullable=False, index=True)
    source = Column(String(120), nullable=False)
    observed_at = Column(DateTime, nullable=True, index=True)
    generated_at = Column(DateTime, nullable=False, default=datetime.utcnow, index=True)
    payload_json = Column(Text, nullable=False)

class ContactMessage(Base):
    __tablename__ = "contact_messages"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), nullable=False)
    subject = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    company = Column(String(255), nullable=True)
    status = Column(String(32), nullable=False, default="new")
    ip = Column(String(64), nullable=True)
    user_agent = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class ArticleComment(Base):
    __tablename__ = "article_comments"
    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(255), nullable=False, index=True)
    locale = Column(String(16), nullable=False, default="en")
    author_name = Column(String(100), nullable=False)
    email = Column(String(255), nullable=True)
    body = Column(Text, nullable=False)
    status = Column(String(20), nullable=False, default="pending", index=True)
    ip = Column(String(64), nullable=True)
    user_agent = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class OnchainWhaleDailySnapshot(Base):
    __tablename__ = "onchain_whale_daily_snapshots"
    __table_args__ = (UniqueConstraint("snapshot_date", "asset", "rank", name="uq_whale_snapshot_date_asset_rank"), Index("ix_whale_snapshot_asset_date_rank", "asset", "snapshot_date", "rank"))
    id = Column(Integer, primary_key=True, index=True)
    snapshot_date = Column(String(10), nullable=False, index=True)
    snapshot_time = Column(String(40), nullable=False)
    chain = Column(String(32), nullable=False)
    asset = Column(String(16), nullable=False, index=True)
    rank = Column(Integer, nullable=False)
    rank_limit = Column(Integer, nullable=False, default=1000)
    address = Column(String(128), nullable=False, index=True)
    balance = Column(String(80), nullable=False)
    balance_usd = Column(Numeric(24, 4), nullable=True)
    label = Column(String(255), nullable=False, default="unknown")
    label_confidence = Column(Numeric(6, 4), nullable=False, default=Decimal("0"))
    destination_class = Column(String(64), nullable=True)
    flow_confidence = Column(Numeric(6, 4), nullable=True)
    flow_edges_json = Column(Text, nullable=False, default="[]")
    evidence_json = Column(Text, nullable=False, default="{}")
    source_mode = Column(String(80), nullable=False)
    source_url = Column(String(500), nullable=True)
    raw_hash = Column(String(64), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class OnchainWhaleSnapshotRun(Base):
    __tablename__ = "onchain_whale_snapshot_runs"
    id = Column(Integer, primary_key=True, index=True)
    run_id = Column(String(80), nullable=False, unique=True, index=True)
    task_name = Column(String(80), nullable=False)
    snapshot_date = Column(String(10), nullable=True)
    chain = Column(String(32), nullable=True)
    asset = Column(String(16), nullable=True)
    rank_limit = Column(Integer, nullable=True)
    source_mode = Column(String(80), nullable=True)
    source_hash = Column(String(64), nullable=True)
    rows_imported = Column(Integer, nullable=False, default=0)
    status = Column(String(24), nullable=False)
    output_json = Column(Text, nullable=False, default="{}")
    error_message = Column(Text, nullable=True)
    started_at = Column(DateTime, default=datetime.utcnow, index=True)
    finished_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
