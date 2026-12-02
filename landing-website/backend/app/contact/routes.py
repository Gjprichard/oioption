"""
联系表单路由
"""
import html
import httpx
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.schemas import MessageResponse
from app.contact.schemas import ContactRequest
from app.database.connection import get_db
from app.database.models import ContactMessage
from app.email.sender import send_email
from app.config import settings
from app.i18n import get_request_locale, t
from app.security.api_limiter import limiter


router = APIRouter(prefix="/contact", tags=["联系"])


async def send_telegram_notification(message: str) -> bool:
    """
    发送 Telegram 通知
    需要配置 TELEGRAM_BOT_TOKEN 和 TELEGRAM_CHAT_ID
    """
    if not settings.TELEGRAM_BOT_TOKEN or not settings.TELEGRAM_CHAT_ID:
        print("[TELEGRAM] Bot Token 或 Chat ID 未配置，跳过 Telegram 通知")
        return False
    
    try:
        url = f"https://api.telegram.org/bot{settings.TELEGRAM_BOT_TOKEN}/sendMessage"
        
        # 获取代理配置 (与 trading/reporting/telegram_reporter.py 保持一致)
        import os
        proxy = os.getenv('BINANCE_PROXY') or os.getenv('HTTPS_PROXY') or os.getenv('HTTP_PROXY')
        proxies = {'http://': proxy, 'https://': proxy} if proxy else None
        
        async with httpx.AsyncClient(proxies=proxies) as client:
            response = await client.post(
                url,
                json={
                    "chat_id": settings.TELEGRAM_CHAT_ID,
                    "text": message,
                    "parse_mode": "HTML",
                },
                timeout=10
            )
            if response.status_code == 200:
                print("[TELEGRAM] 通知发送成功")
                return True
            else:
                print(f"[TELEGRAM] 发送失败: {response.status_code} - {response.text}")
                return False
    except Exception as e:
        print(f"[TELEGRAM] 发送异常: {e}")
        return False


async def _build_contact_html(data: ContactRequest) -> str:
    """
    构建联系表单邮件 HTML。
    所有用户输入都经过 HTML 转义，防止 XSS 攻击。
    """
    # 转义所有用户输入
    safe_name = html.escape(data.name)
    safe_email = html.escape(data.email)
    safe_subject = html.escape(data.subject)
    safe_message = html.escape(data.message)
    safe_company = html.escape(data.company) if data.company else ""
    
    company_html = f'<p><strong>公司：</strong> {safe_company}</p>' if safe_company else ''
    
    return f"""
    <html>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2>新联系表单提交</h2>
        <p><strong>姓名：</strong> {safe_name}</p>
        <p><strong>邮箱：</strong> {safe_email}</p>
        <p><strong>主题：</strong> {safe_subject}</p>
        {company_html}
        <p><strong>留言：</strong></p>
        <p style="white-space: pre-wrap;">{safe_message}</p>
        <p style="margin-top:16px;font-size:12px;color:#777;">此邮件由系统自动发送，请在后台跟进。</p>
    </body>
    </html>
    """


@router.post("", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
async def submit_contact(
    request: Request,
    response: Response,
    data: ContactRequest,
    db: AsyncSession = Depends(get_db),
):
    """接收联系表单并发送通知邮件（限制5次/分钟）。"""
    locale = get_request_locale(request)
    # 存储到数据库
    record = ContactMessage(
        name=data.name,
        email=data.email,
        subject=data.subject,
        message=data.message,
        company=data.company,
        status="new",
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("User-Agent", "")[:255],
        created_at=datetime.utcnow(),
    )
    db.add(record)
    await db.commit()

    # 发送通知邮件（可选，失败不影响表单提交）
    to_email = (
        settings.CONTACT_RECEIVER_EMAIL
        or settings.SMTP_USER
        or settings.FROM_EMAIL
    )
    
    if to_email:
        subject = t(locale, "contact.mail_subject", subject=data.subject)
        html_content = await _build_contact_html(data)
        email_ok = await send_email(to_email, subject, html_content)
        if not email_ok:
            print(f"[WARN] 联系表单邮件发送失败，但数据已保存。ID: {record.id}")

    # 发送 Telegram 通知
    tg_message = (
        f"📬 <b>新联系表单</b>\n\n"
        f"👤 <b>姓名:</b> {html.escape(data.name)}\n"
        f"📧 <b>邮箱:</b> {html.escape(data.email)}\n"
        f"📋 <b>主题:</b> {html.escape(data.subject)}\n"
        f"💬 <b>留言:</b>\n{html.escape(data.message)}\n\n"
        f"⏰ <b>时间:</b> {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC"
    )
    await send_telegram_notification(tg_message)

    return MessageResponse(
        message=t(locale, "contact.submitted"),
        success=True
    )
