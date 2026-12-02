"""
数据库模型定义
"""
from datetime import datetime
from typing import Optional
from sqlalchemy import Column, Integer, String, DateTime, Boolean, ForeignKey, Numeric, Text, LargeBinary, UniqueConstraint, Index
from sqlalchemy.orm import relationship
from app.database.connection import Base
from decimal import Decimal


class User(Base):
    """用户表"""
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    phone = Column(String(20), nullable=True)
    password_hash = Column(String(255), nullable=False)
    
    # 状态
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    is_admin = Column(Boolean, default=False)
    feature_denylist_json = Column(Text, nullable=False, default="[]")
    
    # 时间戳
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_login = Column(DateTime, nullable=True)
    
    # 关联
    licenses = relationship("License", back_populates="user")
    orders = relationship("Order", back_populates="user")


class OutreachSettings(Base):
    """推广邮件全局设置"""
    __tablename__ = "outreach_settings"

    id = Column(Integer, primary_key=True, index=True)
    global_daily_cap = Column(Integer, nullable=False, default=300)
    global_hourly_cap = Column(Integer, nullable=False, default=45)
    per_campaign_hourly_cap = Column(Integer, nullable=False, default=25)
    per_domain_daily_cap = Column(Integer, nullable=False, default=2)
    auto_select_locale_template = Column(Boolean, default=True)
    locale_fallback = Column(String(16), nullable=False, default="en")
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class EquityMarketSnapshot(Base):
    """Durable public US-equity market-state snapshot.

    The landing API may cache a response in memory for latency, but readiness
    and cross-process readers use this row as the durable source of the latest
    verified benchmark calculation.
    """

    __tablename__ = "equity_market_snapshots"

    id = Column(Integer, primary_key=True, index=True)
    snapshot_key = Column(String(80), unique=True, nullable=False, index=True)
    status = Column(String(20), nullable=False, index=True)
    source = Column(String(120), nullable=False)
    observed_at = Column(DateTime, nullable=True, index=True)
    generated_at = Column(DateTime, nullable=False, default=datetime.utcnow, index=True)
    payload_json = Column(Text, nullable=False)


class License(Base):
    """授权表"""
    __tablename__ = "licenses"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=True)  # 关联订单，用于精确退款
    
    # 套餐信息
    plan_type = Column(String(50), nullable=False)  # free, basic, professional, enterprise
    billing_cycle = Column(String(20), nullable=False)  # permanent, 7days, 1month, 3months, 6months, 1year
    
    # 有效期
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime, nullable=False)
    
    # 状态
    is_active = Column(Boolean, default=True)
    
    # 时间戳
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # 关联
    user = relationship("User", back_populates="licenses")


class Order(Base):
    """订单表"""
    __tablename__ = "orders"
    
    id = Column(Integer, primary_key=True, index=True)
    order_no = Column(String(50), unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # 下单时可能还没有用户
    
    # 订单信息
    email = Column(String(255), nullable=False)
    name = Column(String(100), nullable=False)
    phone = Column(String(20), nullable=True)
    
    # 套餐信息
    plan_type = Column(String(50), nullable=False)
    billing_cycle = Column(String(20), nullable=False)
    
    # 金额
    amount = Column(Numeric(10, 2), nullable=False)
    currency = Column(String(10), default="USD")
    
    # 支付信息
    payment_method = Column(String(50), nullable=False)  # btc, eth, usdt_erc20, usdt_trc20
    payment_address = Column(String(255), nullable=True)  # 收款地址
    payment_tx_hash = Column(String(255), nullable=True)  # 交易哈希
    settled_amount_usd = Column(Numeric(12, 4), nullable=True)  # 实际入账金额（USD）
    
    # 状态
    status = Column(String(20), default="pending")  # pending, paid, completed, cancelled, pending_refund, refunded
    
    # 时间戳
    created_at = Column(DateTime, default=datetime.utcnow)
    paid_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    
    # 备注
    notes = Column(Text, nullable=True)
    refund_reason = Column(Text, nullable=True)
    refund_reference = Column(String(255), nullable=True)
    refund_destination = Column(String(255), nullable=True)
    refund_processed_at = Column(DateTime, nullable=True)
    refund_processed_by = Column(String(255), nullable=True)
    client_ip = Column(String(64), nullable=True)
    user_agent = Column(String(255), nullable=True)
    referer = Column(String(500), nullable=True)
    risk_score = Column(Integer, nullable=False, default=0)
    risk_flags_json = Column(Text, nullable=False, default="[]")
    email_verified_at = Column(DateTime, nullable=True)
    email_verification_id = Column(Integer, nullable=True)
    
    # 关联
    user = relationship("User", back_populates="orders")


class PaymentAddress(Base):
    """支付地址表 - 用于追踪每笔订单的唯一收款地址"""
    __tablename__ = "payment_addresses"
    
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    
    # 地址信息
    currency = Column(String(20), nullable=False)  # BTC, ETH, USDT_ERC20, USDT_TRC20
    address = Column(String(255), nullable=False)
    
    # 期望金额
    expected_amount = Column(Numeric(20, 8), nullable=False)
    received_amount = Column(Numeric(20, 8), default=0)
    
    # 交易哈希（防止重放攻击，全局唯一）
    tx_hash = Column(String(255), unique=True, index=True, nullable=True)
    
    # 状态
    is_confirmed = Column(Boolean, default=False)
    confirmations = Column(Integer, default=0)
    
    # 时间戳
    created_at = Column(DateTime, default=datetime.utcnow)
    confirmed_at = Column(DateTime, nullable=True)


class PaymentEmailVerification(Base):
    """支付前邮箱验证码与一次性下单令牌。"""
    __tablename__ = "payment_email_verifications"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), nullable=False, index=True)
    code_hash = Column(String(128), nullable=False)
    order_token_hash = Column(String(128), nullable=True, unique=True, index=True)
    purpose = Column(String(32), nullable=False, default="checkout")
    client_ip = Column(String(64), nullable=True, index=True)
    user_agent = Column(String(255), nullable=True)
    risk_score = Column(Integer, nullable=False, default=0)
    risk_flags_json = Column(Text, nullable=False, default="[]")
    attempts = Column(Integer, nullable=False, default=0)
    sent_at = Column(DateTime, default=datetime.utcnow, index=True)
    expires_at = Column(DateTime, nullable=False, index=True)
    verified_at = Column(DateTime, nullable=True)
    consumed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)


class PaymentCaptchaChallenge(Base):
    """支付前一次性图形验证码。"""
    __tablename__ = "payment_captcha_challenges"

    id = Column(Integer, primary_key=True, index=True)
    captcha_id = Column(String(64), nullable=False, unique=True, index=True)
    answer_hash = Column(String(128), nullable=False)
    client_ip = Column(String(64), nullable=True, index=True)
    user_agent = Column(String(255), nullable=True)
    attempts = Column(Integer, nullable=False, default=0)
    expires_at = Column(DateTime, nullable=False, index=True)
    consumed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)


class ContactMessage(Base):
    """联系表单提交记录"""
    __tablename__ = "contact_messages"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), nullable=False)
    subject = Column(String(120), nullable=False)
    message = Column(Text, nullable=False)
    company = Column(String(255), nullable=True)
    status = Column(String(20), default="new")  # new / replied / closed
    ip = Column(String(64), nullable=True)
    user_agent = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class ArticleComment(Base):
    """公开文章评论"""
    __tablename__ = "article_comments"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(160), nullable=False, index=True)
    locale = Column(String(16), nullable=False, default="en", index=True)
    author_name = Column(String(80), nullable=False)
    email = Column(String(255), nullable=True)
    body = Column(Text, nullable=False)
    status = Column(String(20), nullable=False, default="pending", index=True)
    ip = Column(String(64), nullable=True)
    user_agent = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)


class InstitutionalLead(Base):
    """机构客户线索"""
    __tablename__ = "institutional_leads"

    id = Column(Integer, primary_key=True, index=True)
    institution_name = Column(String(120), nullable=False, index=True)
    contact_name = Column(String(80), nullable=False)
    work_email = Column(String(255), nullable=False, index=True)
    phone = Column(String(32), nullable=True)
    telegram = Column(String(64), nullable=True)
    country = Column(String(64), nullable=False, index=True)
    client_type = Column(String(32), nullable=False, index=True)
    professional_status = Column(String(32), nullable=False)
    existing_venues_json = Column(Text, nullable=False, default="[]")
    is_public_email_domain = Column(Boolean, default=False)
    quality_score = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    rfq_requests = relationship("InstitutionalRFQRequest", back_populates="institution_lead")


class InstitutionalRFQRequest(Base):
    """机构 RFQ 主表"""
    __tablename__ = "institutional_rfq_requests"

    id = Column(Integer, primary_key=True, index=True)
    rfq_code = Column(String(40), unique=True, index=True, nullable=False)
    public_reference = Column(String(24), unique=True, index=True, nullable=False)
    institution_lead_id = Column(Integer, ForeignKey("institutional_leads.id"), nullable=False, index=True)
    source_channel = Column(String(50), nullable=False, default="block_rfq_page")
    rfq_type = Column(String(32), nullable=False)
    quote_intent = Column(String(32), nullable=False)
    strategy_template = Column(String(32), nullable=True)
    underlyings_json = Column(Text, nullable=False, default="[]")
    product_scope_json = Column(Text, nullable=False, default="[]")
    indicative_notional_usd = Column(Numeric(18, 2), nullable=False)
    size_bucket = Column(String(20), nullable=False)
    urgency = Column(String(20), nullable=False)
    desired_response_deadline = Column(DateTime, nullable=True)
    additional_context_short = Column(Text, nullable=True)
    quote_type_preference = Column(String(32), nullable=False)
    anonymity_level = Column(String(32), nullable=False)
    partial_fill_policy = Column(String(32), nullable=False)
    venue_preferences_json = Column(Text, nullable=False, default="[]")
    communication_preference_json = Column(Text, nullable=False, default="[]")
    quote_validity_expectation = Column(String(32), nullable=True)
    trade_objective_json = Column(Text, nullable=False, default="[]")
    hedge_required = Column(String(20), nullable=False)
    benchmark_reference = Column(String(20), nullable=True)
    target_level = Column(String(120), nullable=True)
    timing_constraints = Column(Text, nullable=True)
    current_position_context = Column(Text, nullable=True)
    structure_notes = Column(Text, nullable=True)
    attachment_notes = Column(Text, nullable=True)
    additional_notes = Column(Text, nullable=True)
    nda_required = Column(Boolean, default=False)
    jurisdiction_ack = Column(Boolean, default=False)
    sanctions_ack = Column(Boolean, default=False)
    status = Column(String(32), nullable=False, default="submitted", index=True)
    internal_priority = Column(Integer, nullable=False, default=50, index=True)
    assignee = Column(String(255), nullable=True, index=True)
    internal_tags_json = Column(Text, nullable=False, default="[]")
    leg_count = Column(Integer, nullable=False, default=0)
    has_attachments = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    institution_lead = relationship("InstitutionalLead", back_populates="rfq_requests")
    legs = relationship("InstitutionalRFQLeg", back_populates="rfq_request", cascade="all, delete-orphan")
    attachments = relationship("InstitutionalRFQAttachment", back_populates="rfq_request", cascade="all, delete-orphan")
    events = relationship("InstitutionalRFQEvent", back_populates="rfq_request", cascade="all, delete-orphan")
    compliance_reviews = relationship(
        "InstitutionalRFQComplianceReview",
        back_populates="rfq_request",
        cascade="all, delete-orphan",
    )


class InstitutionalRFQLeg(Base):
    """机构 RFQ 交易腿"""
    __tablename__ = "institutional_rfq_legs"

    id = Column(Integer, primary_key=True, index=True)
    rfq_request_id = Column(Integer, ForeignKey("institutional_rfq_requests.id"), nullable=False, index=True)
    leg_index = Column(Integer, nullable=False)
    instrument_type = Column(String(20), nullable=False)
    buy_sell = Column(String(10), nullable=False)
    option_type = Column(String(10), nullable=True)
    underlying = Column(String(20), nullable=False)
    expiry = Column(String(32), nullable=False)
    strike = Column(Numeric(20, 8), nullable=True)
    quantity = Column(Numeric(20, 8), nullable=False)
    quantity_unit = Column(String(20), nullable=False)
    ratio = Column(Numeric(12, 4), nullable=True)
    quote_currency = Column(String(20), nullable=False)
    venue_preference = Column(String(32), nullable=True)
    margin_mode = Column(String(32), nullable=True)
    hedge_leg_flag = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    rfq_request = relationship("InstitutionalRFQRequest", back_populates="legs")


class InstitutionalRFQAttachment(Base):
    """机构 RFQ 附件"""
    __tablename__ = "institutional_rfq_attachments"

    id = Column(Integer, primary_key=True, index=True)
    rfq_request_id = Column(Integer, ForeignKey("institutional_rfq_requests.id"), nullable=False, index=True)
    storage_key = Column(String(255), unique=True, index=True, nullable=False)
    original_filename = Column(String(255), nullable=False)
    content_type = Column(String(120), nullable=False)
    size_bytes = Column(Integer, nullable=False)
    uploaded_by = Column(String(50), nullable=False, default="public")
    created_at = Column(DateTime, default=datetime.utcnow)

    rfq_request = relationship("InstitutionalRFQRequest", back_populates="attachments")


class InstitutionalRFQEvent(Base):
    """机构 RFQ 审计事件"""
    __tablename__ = "institutional_rfq_events"

    id = Column(Integer, primary_key=True, index=True)
    rfq_request_id = Column(Integer, ForeignKey("institutional_rfq_requests.id"), nullable=False, index=True)
    event_type = Column(String(40), nullable=False, index=True)
    actor_type = Column(String(20), nullable=False)
    actor_id = Column(String(255), nullable=True)
    summary = Column(Text, nullable=False)
    metadata_json = Column(Text, nullable=False, default="{}")
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    rfq_request = relationship("InstitutionalRFQRequest", back_populates="events")


class InstitutionalRFQComplianceReview(Base):
    """机构 RFQ 合规审核记录"""
    __tablename__ = "institutional_rfq_compliance_reviews"

    id = Column(Integer, primary_key=True, index=True)
    rfq_request_id = Column(Integer, ForeignKey("institutional_rfq_requests.id"), nullable=False, index=True)
    jurisdiction_result = Column(String(24), nullable=False)
    sanctions_result = Column(String(24), nullable=False)
    restricted_product_result = Column(String(24), nullable=False)
    reviewer = Column(String(255), nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    rfq_request = relationship("InstitutionalRFQRequest", back_populates="compliance_reviews")


class PasswordResetToken(Base):
    """密码重置令牌"""
    __tablename__ = "password_reset_tokens"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    token = Column(String(100), unique=True, index=True, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    used = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User")


class CustodyAccount(Base):
    """
    资金托管账户（母/子账户）
    - 母账户：集中归集
    - 子账户：每个订单对应一个子账户/子地址
    """
    __tablename__ = "custody_accounts"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    account_type = Column(String(20), nullable=False)  # parent / child
    parent_id = Column(Integer, ForeignKey("custody_accounts.id"), nullable=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=True)  # 关联订单（仅子账户）
    address = Column(String(255), nullable=False)
    currency = Column(String(20), nullable=False, default="USD")
    balance_usd = Column(Numeric(14, 4), default=Decimal("0"))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    parent = relationship("CustodyAccount", remote_side=[id])


class UserAPISettings(Base):
    """
    用户API密钥设置表
    
    存储用户的交易所API配置，使用Fernet加密存储敏感信息。
    每个用户+交易所组合唯一。
    """
    __tablename__ = "user_api_settings"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    
    # 交易所标识
    exchange = Column(String(50), nullable=False)  # okx, deribit, binance
    
    # 加密存储的API密钥（使用Fernet加密）
    api_key_encrypted = Column(LargeBinary, nullable=False)
    api_secret_encrypted = Column(LargeBinary, nullable=False)
    api_passphrase_encrypted = Column(LargeBinary, nullable=True)  # OKX专用
    
    # 交易配置
    leverage = Column(Integer, default=10)
    initial_capital_usd = Column(Numeric(12, 2), default=500)
    symbol = Column(String(50), default="BTC-USDT-SWAP")
    auto_trade_enabled = Column(Boolean, default=False)
    
    # 状态
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)  # API连接测试是否通过
    last_verified_at = Column(DateTime, nullable=True)
    
    # 配置同步状态
    config_synced = Column(Boolean, default=False)  # 是否已同步到主系统配置文件
    config_synced_at = Column(DateTime, nullable=True)
    
    # 时间戳
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关联
    user = relationship("User", backref="api_settings")
    
    # 唯一约束：每个用户每个交易所只能有一条配置
    __table_args__ = (
        # 复合唯一约束
        {'sqlite_autoincrement': True},
    )


class UserTradingProfile(Base):
    """
    用户交易档案表
    
    存储用户的完整交易配置profile，与主系统配置文件结构一致。
    JSON格式存储便于灵活扩展。
    """
    __tablename__ = "user_trading_profiles"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    
    # 完整配置JSON（与主系统trading_config.json结构一致）
    config_json = Column(Text, nullable=False, default="{}")
    
    # 版本控制
    version = Column(Integer, default=1)
    
    # 时间戳
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关联
    user = relationship("User", backref="trading_profile")


class CustodyTransfer(Base):
    """母/子账户资金划转记录（归集、退款等）"""
    __tablename__ = "custody_transfers"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=True)
    # from_account_id 可为空，代表外部来款（充值）
    from_account_id = Column(Integer, ForeignKey("custody_accounts.id"), nullable=True)
    # to_account_id 可为空，用于标记向外部（用户退款）或从外部流入
    to_account_id = Column(Integer, ForeignKey("custody_accounts.id"), nullable=True)
    amount_usd = Column(Numeric(14, 4), nullable=False)
    reason = Column(String(50), nullable=False)  # auto_sweep, refund_out, refund_fund, manual
    status = Column(String(20), default="completed")  # completed / failed
    created_at = Column(DateTime, default=datetime.utcnow)
    note = Column(Text, nullable=True)


class SSOToken(Base):
    """
    一次性SSO授权码
    
    用于安全地跨域传递用户身份，避免在URL中暴露JWT Token。
    - 有效期30秒
    - 只能使用一次
    - 使用后立即删除
    """
    __tablename__ = "sso_tokens"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    code = Column(String(64), unique=True, index=True, nullable=False)  # 一次性授权码
    expires_at = Column(DateTime, nullable=False)
    used = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # 关联
    user = relationship("User")


class OutreachRecipient(Base):
    """推广邮件收件人"""
    __tablename__ = "outreach_recipients"

    id = Column(Integer, primary_key=True, index=True)
    institution_name = Column(String(120), nullable=False, index=True)
    contact_name = Column(String(80), nullable=True)
    email = Column(String(255), nullable=False, unique=True, index=True)
    lead_type = Column(String(32), nullable=False, default="institution")
    job_title = Column(String(160), nullable=True)
    social_url = Column(String(500), nullable=True)
    focus_score = Column(Integer, nullable=False, default=0)
    region = Column(String(64), nullable=True, index=True)
    country = Column(String(64), nullable=True)
    timezone = Column(String(64), nullable=False, default="UTC")
    locale = Column(String(16), nullable=False, default="en")
    send_window = Column(String(20), nullable=False, default="morning")
    status = Column(String(20), nullable=False, default="active", index=True)  # active / paused / suppressed
    segment = Column(String(32), nullable=False, default="other", index=True)
    persona = Column(String(32), nullable=False, default="trader_desk", index=True)
    warmth = Column(String(20), nullable=False, default="cold", index=True)
    priority_tier = Column(String(8), nullable=False, default="B", index=True)
    crm_stage = Column(String(32), nullable=False, default="new", index=True)
    source = Column(String(32), nullable=False, default="manual")
    tags_json = Column(Text, nullable=False, default="[]")
    notes = Column(Text, nullable=True)
    last_sent_at = Column(DateTime, nullable=True)
    last_replied_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    deliveries = relationship("OutreachDelivery", back_populates="recipient")


class OutreachSocialLead(Base):
    """公开社交档案线索池"""
    __tablename__ = "outreach_social_leads"

    id = Column(Integer, primary_key=True, index=True)
    institution_name = Column(String(120), nullable=False, index=True)
    website = Column(String(500), nullable=True)
    region = Column(String(64), nullable=True, index=True)
    country = Column(String(64), nullable=True, index=True)
    timezone = Column(String(64), nullable=False, default="UTC")
    locale = Column(String(16), nullable=False, default="en")
    segment = Column(String(32), nullable=False, default="other", index=True)
    persona = Column(String(32), nullable=False, default="trader_desk", index=True)
    warmth = Column(String(20), nullable=False, default="cold", index=True)
    priority_tier = Column(String(8), nullable=False, default="B", index=True)
    crm_stage = Column(String(32), nullable=False, default="new", index=True)
    platform = Column(String(32), nullable=False, default="linkedin", index=True)
    profile_url = Column(String(500), nullable=False, unique=True, index=True)
    contact_name = Column(String(80), nullable=True)
    job_title = Column(String(160), nullable=True)
    contact_seniority = Column(String(32), nullable=True, index=True)
    focus_score = Column(Integer, nullable=False, default=0)
    crypto_focus_confirmed = Column(Boolean, default=False, index=True)
    institution_match = Column(Boolean, default=False, index=True)
    search_query = Column(String(500), nullable=True)
    source_title = Column(String(500), nullable=True)
    source_snippet = Column(Text, nullable=True)
    source = Column(String(32), nullable=False, default="public_discovery")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class OutreachTemplate(Base):
    """推广邮件模板"""
    __tablename__ = "outreach_templates"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(64), nullable=False, unique=True, index=True)
    name = Column(String(120), nullable=False)
    locale = Column(String(16), nullable=False, default="en")
    subject_template = Column(Text, nullable=False)
    plain_text_template = Column(Text, nullable=True)
    html_template = Column(Text, nullable=False)
    template_kind = Column(String(32), nullable=False, default="cold_intro", index=True)
    target_persona = Column(String(32), nullable=False, default="all", index=True)
    target_warmth = Column(String(20), nullable=False, default="all", index=True)
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    campaigns = relationship("OutreachCampaign", back_populates="template")
    deliveries = relationship("OutreachDelivery", back_populates="template")


class OutreachCampaign(Base):
    """推广活动配置"""
    __tablename__ = "outreach_campaigns"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(64), nullable=True, unique=True, index=True)
    name = Column(String(120), nullable=False)
    template_id = Column(Integer, ForeignKey("outreach_templates.id"), nullable=False)
    status = Column(String(20), nullable=False, default="paused", index=True)  # draft / active / paused
    schedule_mode = Column(String(20), nullable=False, default="daily")  # daily / manual
    campaign_type = Column(String(32), nullable=False, default="cold_outreach", index=True)  # cold_outreach / daily_brief
    send_window = Column(String(20), nullable=False, default="morning")  # morning / lunch
    weekdays_json = Column(Text, nullable=False, default="[0, 1, 2, 3, 4]")
    sequence_group = Column(String(64), nullable=True, index=True)
    sequence_step = Column(Integer, nullable=False, default=1)
    min_days_since_previous_step = Column(Integer, nullable=False, default=0)
    target_segment = Column(String(500), nullable=False, default="all", index=True)
    target_persona = Column(String(32), nullable=False, default="all", index=True)
    target_warmth = Column(String(20), nullable=False, default="all", index=True)
    required_crm_stages_json = Column(Text, nullable=False, default="[]")
    block_if_replied = Column(Boolean, default=True)
    daily_cap = Column(Integer, nullable=False, default=20)
    max_recipients_per_run = Column(Integer, nullable=False, default=20)
    cooldown_hours = Column(Integer, nullable=False, default=20)
    notes = Column(Text, nullable=True)
    last_run_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    template = relationship("OutreachTemplate", back_populates="campaigns")
    deliveries = relationship("OutreachDelivery", back_populates="campaign")


class OutreachDelivery(Base):
    """推广邮件发送记录"""
    __tablename__ = "outreach_deliveries"
    __table_args__ = (
        UniqueConstraint(
            "campaign_id",
            "recipient_id",
            "scheduled_local_date",
            name="uq_outreach_campaign_recipient_local_date",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey("outreach_campaigns.id"), nullable=False, index=True)
    recipient_id = Column(Integer, ForeignKey("outreach_recipients.id"), nullable=False, index=True)
    template_id = Column(Integer, ForeignKey("outreach_templates.id"), nullable=False, index=True)
    scheduled_local_date = Column(String(10), nullable=False, index=True)
    scheduled_for = Column(DateTime, nullable=False, index=True)
    status = Column(String(20), nullable=False, default="queued", index=True)  # queued / sent / mocked / failed / skipped
    delivery_source = Column(String(20), nullable=False, default="automatic", index=True)  # automatic / manual
    triggered_by_email = Column(String(255), nullable=True)
    rendered_subject = Column(Text, nullable=False)
    rendered_text = Column(Text, nullable=True)
    rendered_html = Column(Text, nullable=False)
    sequence_group = Column(String(64), nullable=True, index=True)
    sequence_step = Column(Integer, nullable=False, default=1)
    error_message = Column(Text, nullable=True)
    sent_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    campaign = relationship("OutreachCampaign", back_populates="deliveries")
    recipient = relationship("OutreachRecipient", back_populates="deliveries")
    template = relationship("OutreachTemplate", back_populates="deliveries")
    attempts = relationship("OutreachDeliveryAttempt", back_populates="delivery")


class OutreachDeliveryAttempt(Base):
    """推广邮件单次尝试记录"""
    __tablename__ = "outreach_delivery_attempts"

    id = Column(Integer, primary_key=True, index=True)
    delivery_id = Column(Integer, ForeignKey("outreach_deliveries.id"), nullable=False, index=True)
    template_id = Column(Integer, ForeignKey("outreach_templates.id"), nullable=False, index=True)
    attempted_at = Column(DateTime, nullable=False, index=True)
    status = Column(String(20), nullable=False, index=True)  # sent / mocked / failed
    delivery_source = Column(String(20), nullable=False, default="automatic", index=True)  # automatic / manual
    triggered_by_email = Column(String(255), nullable=True)
    rendered_subject = Column(Text, nullable=False)
    rendered_text = Column(Text, nullable=True)
    rendered_html = Column(Text, nullable=False)
    error_message = Column(Text, nullable=True)
    sent_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    delivery = relationship("OutreachDelivery", back_populates="attempts")


class OnchainWhaleDailySnapshot(Base):
    """营销官网链上大户每日 Top N 快照行。

    只保存排行快照和公开来源证据，不保存原始区块、UTXO、trace 或全量 account state。
    """

    __tablename__ = "onchain_whale_daily_snapshots"
    __table_args__ = (
        UniqueConstraint("snapshot_date", "asset", "rank", name="uq_whale_snapshot_date_asset_rank"),
        UniqueConstraint("snapshot_date", "asset", "address", name="uq_whale_snapshot_date_asset_address"),
        Index("ix_whale_snapshot_asset_date_rank", "asset", "snapshot_date", "rank"),
        Index("ix_whale_snapshot_asset_address", "asset", "address"),
    )

    id = Column(Integer, primary_key=True, index=True)
    snapshot_date = Column(String(10), nullable=False, index=True)
    snapshot_time = Column(String(40), nullable=False, index=True)
    chain = Column(String(32), nullable=False, index=True)
    asset = Column(String(16), nullable=False, index=True)
    rank = Column(Integer, nullable=False, index=True)
    rank_limit = Column(Integer, nullable=False, default=1000)
    address = Column(String(128), nullable=False, index=True)
    balance = Column(String(80), nullable=False)
    balance_usd = Column(Numeric(24, 4), nullable=True)
    label = Column(String(255), nullable=False, default="unknown")
    label_confidence = Column(Numeric(6, 4), nullable=False, default=Decimal("0"))
    destination_class = Column(String(64), nullable=True, index=True)
    flow_confidence = Column(Numeric(6, 4), nullable=True)
    flow_edges_json = Column(Text, nullable=False, default="[]")
    evidence_json = Column(Text, nullable=False, default="{}")
    source_mode = Column(String(80), nullable=False, index=True)
    source_url = Column(String(500), nullable=True)
    raw_hash = Column(String(64), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class OnchainWhaleSnapshotRun(Base):
    """链上大户每日快照导入任务 ledger。"""

    __tablename__ = "onchain_whale_snapshot_runs"
    __table_args__ = (
        Index("ix_whale_snapshot_runs_asset_date", "asset", "snapshot_date"),
        Index("ix_whale_snapshot_runs_task_status", "task_name", "status"),
    )

    id = Column(Integer, primary_key=True, index=True)
    run_id = Column(String(80), nullable=False, unique=True, index=True)
    task_name = Column(String(80), nullable=False, index=True)
    snapshot_date = Column(String(10), nullable=True, index=True)
    chain = Column(String(32), nullable=True, index=True)
    asset = Column(String(16), nullable=True, index=True)
    rank_limit = Column(Integer, nullable=True)
    source_mode = Column(String(80), nullable=True, index=True)
    source_hash = Column(String(64), nullable=True, index=True)
    rows_imported = Column(Integer, nullable=False, default=0)
    status = Column(String(24), nullable=False, index=True)
    output_json = Column(Text, nullable=False, default="{}")
    error_message = Column(Text, nullable=True)
    started_at = Column(DateTime, default=datetime.utcnow, index=True)
    finished_at = Column(DateTime, nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
