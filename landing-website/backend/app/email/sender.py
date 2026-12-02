"""Optional SMTP helper used by the public contact form."""
import smtplib
from email.message import EmailMessage
from app.config import settings

async def send_email(to_email: str, subject: str, html_content: str, text_content: str = "") -> bool:
    if not settings.SMTP_HOST or not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        return False
    message=EmailMessage(); message["From"]=settings.FROM_EMAIL or settings.SMTP_USER; message["To"]=to_email; message["Subject"]=subject
    message.set_content(text_content or html_content); message.add_alternative(html_content, subtype="html")
    try:
        with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
            smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD); smtp.send_message(message)
        return True
    except Exception:
        return False
