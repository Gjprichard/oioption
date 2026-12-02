from __future__ import annotations

"""
Enterprise Email Service
Professional email templates with corporate branding
"""
import aiosmtplib
import json
import os
import re
from pathlib import Path
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime
from jinja2 import Template

from app.config import settings
from app.i18n import SupportedLocale, t


# ========== Corporate Branding Configuration ==========
COMPANY_NAME = "OIOption"
COMPANY_TAGLINE = "Institutional-Grade Options Intelligence"
SUPPORT_EMAIL = "richard@oioption.com"
SUPPORT_TELEGRAM = "@heideger_support"
CURRENT_YEAR = datetime.now().year
RECIPIENT_REJECTION_TEXT_RE = re.compile(
    r"(recipient address rejected|user unknown|unknown user|mailbox unavailable|no such user|no such mailbox|invalid recipient|5\.1\.1)",
    re.IGNORECASE,
)
SMTP_RATE_LIMIT_TEXT_RE = re.compile(
    r"(too many messages|rate limit|rate[- ]?limited|throttl|quota exceeded|sending limit)",
    re.IGNORECASE,
)
SMTP_AUTH_FAILURE_TEXT_RE = re.compile(
    r"(authentication failed|auth(?:entication)? failure|login failed|invalid login|535\s*5\.7\.8|4\.7\.0 temporary authentication failure|connection lost to authentication server)",
    re.IGNORECASE,
)


def _env_flag(name: str) -> bool:
    return os.getenv(name, "").lower() in ("1", "true", "yes", "on")


def _write_dry_run_email(to_email: str, subject: str, html_content: str) -> None:
    output_dir = Path(
        os.getenv(
            "LANDING_EMAIL_DRY_RUN_DIR",
            "/tmp/landing-email-dry-run",
        )
    )
    output_dir.mkdir(parents=True, exist_ok=True)
    timestamp = datetime.utcnow().strftime("%Y%m%dT%H%M%S%f")
    safe_email = to_email.replace("@", "_at_").replace("/", "_")
    target = output_dir / f"{timestamp}_{safe_email}.json"
    target.write_text(
        json.dumps(
            {
                "to_email": to_email,
                "subject": subject,
                "generated_at": datetime.utcnow().isoformat(),
                "html_content": html_content,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )


def get_logo_url() -> str:
    """Get logo URL based on frontend configuration"""
    base_url = settings.FRONTEND_URL.rstrip('/')
    return f"{base_url}/logo.png"


def get_website_url() -> str:
    """Get website URL from configuration"""
    return settings.FRONTEND_URL.rstrip('/')

# Plan name mapping
PLAN_NAMES = {
    "basic": "Standard",
    "professional": "Professional",
    "enterprise": "Enterprise"
}

EMAIL_LANG_TAGS = {
    "zh": "zh-CN",
    "en": "en",
    "ko": "ko-KR",
    "ja": "ja-JP",
    "es": "es-ES",
    "fr": "fr-FR",
    "ru": "ru-RU",
    "pt": "pt-BR",
}

EMAIL_GLOBAL_REPLACEMENTS = {
    "zh": [
        ("Institutional-Grade Options Intelligence", "机构级期权智能分析"),
        ("Website", "官网"),
        ("Documentation", "文档"),
        ("Privacy Policy", "隐私政策"),
        ("Terms of Service", "服务条款"),
        ("Compliance", "合规"),
        ("Refund Policy", "退款政策"),
        ("All rights reserved.", "保留所有权利。"),
        ("This is an automated message. Please do not reply directly to this email.", "此邮件为系统自动发送，请勿直接回复。"),
        ("This is an automated security notification. Please do not reply directly to this email.", "此邮件为系统安全通知，请勿直接回复。"),
        ("This is an automated confirmation. Please do not reply directly to this email.", "此邮件为系统自动确认邮件，请勿直接回复。"),
        ("This is an automated transaction confirmation. Please do not reply directly to this email.", "此邮件为系统自动交易确认邮件，请勿直接回复。"),
        ("This is an automated notification. Please do not reply directly to this email.", "此邮件为系统自动通知，请勿直接回复。"),
    ],
    "ko": [
        ("Institutional-Grade Options Intelligence", "기관급 옵션 인텔리전스"),
        ("Website", "웹사이트"),
        ("Documentation", "문서"),
        ("Privacy Policy", "개인정보 처리방침"),
        ("Terms of Service", "서비스 약관"),
        ("Compliance", "컴플라이언스"),
        ("Refund Policy", "환불 정책"),
        ("All rights reserved.", "모든 권리 보유."),
        ("This is an automated message. Please do not reply directly to this email.", "이 메일은 자동 발송되었습니다. 직접 회신하지 마세요."),
        ("This is an automated security notification. Please do not reply directly to this email.", "이 메일은 자동 보안 알림입니다. 직접 회신하지 마세요."),
        ("This is an automated confirmation. Please do not reply directly to this email.", "이 메일은 자동 확인 메일입니다. 직접 회신하지 마세요."),
        ("This is an automated transaction confirmation. Please do not reply directly to this email.", "이 메일은 자동 거래 확인 메일입니다. 직접 회신하지 마세요."),
        ("This is an automated notification. Please do not reply directly to this email.", "이 메일은 자동 알림 메일입니다. 직접 회신하지 마세요."),
    ],
    "ja": [
        ("Institutional-Grade Options Intelligence", "機関投資家向けオプションインテリジェンス"),
        ("Website", "サイト"),
        ("Documentation", "ドキュメント"),
        ("Privacy Policy", "プライバシーポリシー"),
        ("Terms of Service", "利用規約"),
        ("Compliance", "コンプライアンス"),
        ("Refund Policy", "返金ポリシー"),
        ("All rights reserved.", "無断転載を禁じます。"),
        ("This is an automated message. Please do not reply directly to this email.", "このメールは自動送信です。直接返信しないでください。"),
        ("This is an automated security notification. Please do not reply directly to this email.", "このメールは自動セキュリティ通知です。直接返信しないでください。"),
        ("This is an automated confirmation. Please do not reply directly to this email.", "このメールは自動確認メールです。直接返信しないでください。"),
        ("This is an automated transaction confirmation. Please do not reply directly to this email.", "このメールは自動取引確認メールです。直接返信しないでください。"),
        ("This is an automated notification. Please do not reply directly to this email.", "このメールは自動通知メールです。直接返信しないでください。"),
    ],
    "es": [
        ("Institutional-Grade Options Intelligence", "Inteligencia de opciones de nivel institucional"),
        ("Website", "Sitio web"),
        ("Documentation", "Documentación"),
        ("Privacy Policy", "Política de privacidad"),
        ("Terms of Service", "Términos del servicio"),
        ("Compliance", "Cumplimiento"),
        ("Refund Policy", "Política de reembolso"),
        ("All rights reserved.", "Todos los derechos reservados."),
        ("This is an automated message. Please do not reply directly to this email.", "Este es un mensaje automático. No responda directamente a este correo."),
        ("This is an automated security notification. Please do not reply directly to this email.", "Esta es una notificación automática de seguridad. No responda directamente a este correo."),
        ("This is an automated confirmation. Please do not reply directly to this email.", "Esta es una confirmación automática. No responda directamente a este correo."),
        ("This is an automated transaction confirmation. Please do not reply directly to this email.", "Esta es una confirmación automática de transacción. No responda directamente a este correo."),
        ("This is an automated notification. Please do not reply directly to this email.", "Esta es una notificación automática. No responda directamente a este correo."),
    ],
    "fr": [
        ("Institutional-Grade Options Intelligence", "Intelligence options de niveau institutionnel"),
        ("Website", "Site web"),
        ("Documentation", "Documentation"),
        ("Privacy Policy", "Politique de confidentialité"),
        ("Terms of Service", "Conditions d’utilisation"),
        ("Compliance", "Conformité"),
        ("Refund Policy", "Politique de remboursement"),
        ("All rights reserved.", "Tous droits réservés."),
        ("This is an automated message. Please do not reply directly to this email.", "Ce message est envoyé automatiquement. Merci de ne pas répondre directement à cet e-mail."),
        ("This is an automated security notification. Please do not reply directly to this email.", "Cette notification de sécurité est automatique. Merci de ne pas répondre directement à cet e-mail."),
        ("This is an automated confirmation. Please do not reply directly to this email.", "Cette confirmation est automatique. Merci de ne pas répondre directement à cet e-mail."),
        ("This is an automated transaction confirmation. Please do not reply directly to this email.", "Cette confirmation de transaction est automatique. Merci de ne pas répondre directement à cet e-mail."),
        ("This is an automated notification. Please do not reply directly to this email.", "Cette notification est automatique. Merci de ne pas répondre directement à cet e-mail."),
    ],
    "ru": [
        ("Institutional-Grade Options Intelligence", "Институциональная аналитика опционов"),
        ("Website", "Сайт"),
        ("Documentation", "Документация"),
        ("Privacy Policy", "Политика конфиденциальности"),
        ("Terms of Service", "Условия обслуживания"),
        ("Compliance", "Комплаенс"),
        ("Refund Policy", "Политика возврата"),
        ("All rights reserved.", "Все права защищены."),
        ("This is an automated message. Please do not reply directly to this email.", "Это автоматическое сообщение. Пожалуйста, не отвечайте напрямую на это письмо."),
        ("This is an automated security notification. Please do not reply directly to this email.", "Это автоматическое уведомление безопасности. Пожалуйста, не отвечайте напрямую на это письмо."),
        ("This is an automated confirmation. Please do not reply directly to this email.", "Это автоматическое подтверждение. Пожалуйста, не отвечайте напрямую на это письмо."),
        ("This is an automated transaction confirmation. Please do not reply directly to this email.", "Это автоматическое подтверждение транзакции. Пожалуйста, не отвечайте напрямую на это письмо."),
        ("This is an automated notification. Please do not reply directly to this email.", "Это автоматическое уведомление. Пожалуйста, не отвечайте напрямую на это письмо."),
    ],
    "pt": [
        ("Institutional-Grade Options Intelligence", "Inteligência de opções de nível institucional"),
        ("Website", "Site"),
        ("Documentation", "Documentação"),
        ("Privacy Policy", "Política de privacidade"),
        ("Terms of Service", "Termos de serviço"),
        ("Compliance", "Compliance"),
        ("Refund Policy", "Política de reembolso"),
        ("All rights reserved.", "Todos os direitos reservados."),
        ("This is an automated message. Please do not reply directly to this email.", "Esta é uma mensagem automática. Não responda diretamente a este e-mail."),
        ("This is an automated security notification. Please do not reply directly to this email.", "Esta é uma notificação automática de segurança. Não responda diretamente a este e-mail."),
        ("This is an automated confirmation. Please do not reply directly to this email.", "Esta é uma confirmação automática. Não responda diretamente a este e-mail."),
        ("This is an automated transaction confirmation. Please do not reply directly to this email.", "Esta é uma confirmação automática de transação. Não responda diretamente a este e-mail."),
        ("This is an automated notification. Please do not reply directly to this email.", "Esta é uma notificação automática. Não responda diretamente a este e-mail."),
    ],
}

EMAIL_TEMPLATE_REPLACEMENTS = {
    "account": {
        "zh": [
            ("Welcome to OIOption", "欢迎使用 OIOption"),
            ("Thank you for choosing OIOption. Your account has been successfully provisioned and is ready for immediate access. Below you will find your secure login credentials.", "感谢您选择 OIOption。您的账号已成功创建并可立即使用，以下为安全登录信息。"),
            ("Account Email", "账号邮箱"),
            ("Temporary Password", "临时密码"),
            ("Security Notice:", "安全提示："),
            ("For your protection, please change your password immediately upon first login. This temporary password will expire within 24 hours.", "为保障安全，请在首次登录后立即修改密码。此临时密码将在 24 小时内失效。"),
            ("Subscription Details", "订阅详情"),
            ("Plan Type", "套餐类型"),
            ("Valid Until", "有效期至"),
            ("Access Level", "访问级别"),
            ("Full Platform Access", "平台完整访问权限"),
            ("Access Your Dashboard", "进入控制台"),
            ("Should you require any assistance or have questions regarding your account, our dedicated support team is available to help.", "如果您需要任何帮助或对账号有疑问，我们的支持团队将为您提供协助。"),
            ("Support Channels:", "支持渠道："),
            ("If you did not create this account, please contact us immediately.", "如果该账号并非由您创建，请立即联系我们。"),
        ],
        "ko": [
            ("Welcome to OIOption", "OIOption에 오신 것을 환영합니다"),
            ("Thank you for choosing OIOption. Your account has been successfully provisioned and is ready for immediate access. Below you will find your secure login credentials.", "OIOption를 선택해 주셔서 감사합니다. 계정이 성공적으로 생성되었으며 즉시 사용할 수 있습니다. 아래에서 안전한 로그인 정보를 확인하세요."),
            ("Account Email", "계정 이메일"),
            ("Temporary Password", "임시 비밀번호"),
            ("Security Notice:", "보안 안내:"),
            ("Subscription Details", "구독 정보"),
            ("Plan Type", "플랜"),
            ("Valid Until", "만료일"),
            ("Access Level", "접근 권한"),
            ("Full Platform Access", "전체 플랫폼 접근"),
            ("Access Your Dashboard", "대시보드로 이동"),
        ],
        "ja": [
            ("Welcome to OIOption", "OIOption へようこそ"),
            ("Thank you for choosing OIOption. Your account has been successfully provisioned and is ready for immediate access. Below you will find your secure login credentials.", "OIOption をお選びいただきありがとうございます。アカウントは正常に発行され、すぐにご利用いただけます。以下に安全なログイン情報を記載しています。"),
            ("Account Email", "アカウントメール"),
            ("Temporary Password", "仮パスワード"),
            ("Security Notice:", "セキュリティ通知:"),
            ("Subscription Details", "購読情報"),
            ("Plan Type", "プラン"),
            ("Valid Until", "有効期限"),
            ("Access Level", "アクセス権限"),
            ("Full Platform Access", "プラットフォーム全機能アクセス"),
            ("Access Your Dashboard", "ダッシュボードへ"),
        ],
        "es": [
            ("Welcome to OIOption", "Bienvenido a OIOption"),
            ("Thank you for choosing OIOption. Your account has been successfully provisioned and is ready for immediate access. Below you will find your secure login credentials.", "Gracias por elegir OIOption. Su cuenta se ha creado correctamente y está lista para su uso inmediato. A continuación encontrará sus credenciales seguras de acceso."),
            ("Account Email", "Correo de la cuenta"),
            ("Temporary Password", "Contraseña temporal"),
            ("Security Notice:", "Aviso de seguridad:"),
            ("Subscription Details", "Detalles de la suscripción"),
            ("Plan Type", "Plan"),
            ("Valid Until", "Válido hasta"),
            ("Access Level", "Nivel de acceso"),
            ("Full Platform Access", "Acceso completo a la plataforma"),
            ("Access Your Dashboard", "Acceder al panel"),
        ],
        "fr": [
            ("Welcome to OIOption", "Bienvenue sur OIOption"),
            ("Thank you for choosing OIOption. Your account has been successfully provisioned and is ready for immediate access. Below you will find your secure login credentials.", "Merci d’avoir choisi OIOption. Votre compte a été créé avec succès et est prêt à être utilisé immédiatement. Vous trouverez ci-dessous vos identifiants sécurisés."),
            ("Account Email", "E-mail du compte"),
            ("Temporary Password", "Mot de passe temporaire"),
            ("Security Notice:", "Avis de sécurité :"),
            ("Subscription Details", "Détails de l’abonnement"),
            ("Plan Type", "Plan"),
            ("Valid Until", "Valable jusqu’au"),
            ("Access Level", "Niveau d’accès"),
            ("Full Platform Access", "Accès complet à la plateforme"),
            ("Access Your Dashboard", "Accéder au tableau de bord"),
        ],
        "ru": [
            ("Welcome to OIOption", "Добро пожаловать в OIOption"),
            ("Thank you for choosing OIOption. Your account has been successfully provisioned and is ready for immediate access. Below you will find your secure login credentials.", "Спасибо, что выбрали OIOption. Ваш аккаунт успешно создан и готов к использованию. Ниже приведены ваши безопасные данные для входа."),
            ("Account Email", "E-mail аккаунта"),
            ("Temporary Password", "Временный пароль"),
            ("Security Notice:", "Уведомление безопасности:"),
            ("Subscription Details", "Детали подписки"),
            ("Plan Type", "План"),
            ("Valid Until", "Действует до"),
            ("Access Level", "Уровень доступа"),
            ("Full Platform Access", "Полный доступ к платформе"),
            ("Access Your Dashboard", "Открыть дашборд"),
        ],
        "pt": [
            ("Welcome to OIOption", "Bem-vindo ao OIOption"),
            ("Thank you for choosing OIOption. Your account has been successfully provisioned and is ready for immediate access. Below you will find your secure login credentials.", "Obrigado por escolher a OIOption. Sua conta foi provisionada com sucesso e está pronta para uso imediato. Abaixo estão suas credenciais seguras de acesso."),
            ("Account Email", "E-mail da conta"),
            ("Temporary Password", "Senha temporária"),
            ("Security Notice:", "Aviso de segurança:"),
            ("Subscription Details", "Detalhes da assinatura"),
            ("Plan Type", "Plano"),
            ("Valid Until", "Válido até"),
            ("Access Level", "Nível de acesso"),
            ("Full Platform Access", "Acesso completo à plataforma"),
            ("Access Your Dashboard", "Acessar o painel"),
        ],
    },
    "password_reset": {
        "zh": [
            ("Password Reset Request", "密码重置请求"),
            ("We received a request to reset the password associated with your OIOption account.", "我们收到了重置您 OIOption 账号密码的请求。"),
            ("Click the button below to proceed with resetting your password:", "点击下方按钮继续重置密码："),
            ("Reset Your Password", "重置密码"),
            ("Alternatively, you may copy and paste the following URL into your browser:", "或者，您也可以将以下链接复制到浏览器中打开："),
            ("Important:", "重要提示："),
            ("This password reset link will expire in <strong>{{ expire_minutes }} minutes</strong>. If you did not initiate this request, please disregard this email and your password will remain unchanged.", "该密码重置链接将在 <strong>{{ expire_minutes }} 分钟</strong> 后失效。如果此请求并非由您发起，请忽略此邮件，您的密码不会被修改。"),
        ],
        "ko": [
            ("Password Reset Request", "비밀번호 재설정 요청"),
            ("Reset Your Password", "비밀번호 재설정"),
        ],
        "ja": [
            ("Password Reset Request", "パスワード再設定リクエスト"),
            ("Reset Your Password", "パスワードを再設定"),
        ],
        "es": [
            ("Password Reset Request", "Solicitud de restablecimiento de contraseña"),
            ("Reset Your Password", "Restablecer contraseña"),
        ],
        "fr": [
            ("Password Reset Request", "Demande de réinitialisation du mot de passe"),
            ("Reset Your Password", "Réinitialiser votre mot de passe"),
        ],
        "ru": [
            ("Password Reset Request", "Запрос на сброс пароля"),
            ("Reset Your Password", "Сбросить пароль"),
        ],
        "pt": [
            ("Password Reset Request", "Solicitação de redefinição de senha"),
            ("Reset Your Password", "Redefinir senha"),
        ],
    },
    "renewal": {
        "zh": [
            ("Subscription Successfully Renewed", "订阅续费成功"),
            ("Payment Confirmed", "支付已确认"),
            ("Subscription Details", "订阅详情"),
            ("Status", "状态"),
            ("Active", "有效"),
            ("Continue to Dashboard", "继续进入控制台"),
        ],
        "ko": [("Subscription Successfully Renewed", "구독 갱신 완료"), ("Continue to Dashboard", "대시보드로 이동")],
        "ja": [("Subscription Successfully Renewed", "サブスクリプション更新完了"), ("Continue to Dashboard", "ダッシュボードへ進む")],
        "es": [("Subscription Successfully Renewed", "Suscripción renovada correctamente"), ("Continue to Dashboard", "Continuar al panel")],
        "fr": [("Subscription Successfully Renewed", "Abonnement renouvelé avec succès"), ("Continue to Dashboard", "Continuer vers le tableau de bord")],
        "ru": [("Subscription Successfully Renewed", "Подписка успешно продлена"), ("Continue to Dashboard", "Перейти в дашборд")],
        "pt": [("Subscription Successfully Renewed", "Assinatura renovada com sucesso"), ("Continue to Dashboard", "Continuar para o painel")],
    },
    "refund": {
        "zh": [
            ("Refund Notification", "退款通知"),
            ("Refund Summary", "退款摘要"),
            ("Order Reference", "订单号"),
            ("Refund Amount", "退款金额"),
            ("Processing Fee", "手续费"),
            ("Additional Notes:", "补充说明："),
        ],
        "ko": [("Refund Notification", "환불 안내"), ("Refund Summary", "환불 요약"), ("Order Reference", "주문 번호")],
        "ja": [("Refund Notification", "返金通知"), ("Refund Summary", "返金概要"), ("Order Reference", "注文番号")],
        "es": [("Refund Notification", "Notificación de reembolso"), ("Refund Summary", "Resumen del reembolso"), ("Order Reference", "Referencia del pedido")],
        "fr": [("Refund Notification", "Notification de remboursement"), ("Refund Summary", "Résumé du remboursement"), ("Order Reference", "Référence de commande")],
        "ru": [("Refund Notification", "Уведомление о возврате"), ("Refund Summary", "Сводка возврата"), ("Order Reference", "Номер заказа")],
        "pt": [("Refund Notification", "Notificação de reembolso"), ("Refund Summary", "Resumo do reembolso"), ("Order Reference", "Referência do pedido")],
    },
    "payment_verified": {
        "zh": [
            ("Payment Verified", "支付验证成功"),
            ("Transaction Confirmed", "交易已确认"),
            ("Transaction Details", "交易详情"),
            ("Order Reference", "订单号"),
            ("Subscription Plan", "订阅套餐"),
            ("Order Amount", "订单金额"),
            ("Amount Received", "到账金额"),
            ("Verification Time", "验证时间"),
            ("Transaction Hash:", "交易哈希："),
        ],
        "ko": [("Payment Verified", "결제 확인 완료"), ("Transaction Confirmed", "거래 확인"), ("Transaction Details", "거래 정보")],
        "ja": [("Payment Verified", "支払い確認完了"), ("Transaction Confirmed", "取引確認済み"), ("Transaction Details", "取引情報")],
        "es": [("Payment Verified", "Pago verificado"), ("Transaction Confirmed", "Transacción confirmada"), ("Transaction Details", "Detalles de la transacción")],
        "fr": [("Payment Verified", "Paiement vérifié"), ("Transaction Confirmed", "Transaction confirmée"), ("Transaction Details", "Détails de la transaction")],
        "ru": [("Payment Verified", "Платеж подтвержден"), ("Transaction Confirmed", "Транзакция подтверждена"), ("Transaction Details", "Детали транзакции")],
        "pt": [("Payment Verified", "Pagamento verificado"), ("Transaction Confirmed", "Transação confirmada"), ("Transaction Details", "Detalhes da transação")],
    },
    "payment_failed": {
        "zh": [
            ("Verification Failed", "验证失败"),
            ("Payment Verification Issue", "支付验证异常"),
            ("Reason:", "原因："),
            ("Order Information", "订单信息"),
            ("Order Reference", "订单号"),
            ("Expected Amount", "预期金额"),
            ("Order Created", "订单创建时间"),
            ("Payment Address:", "收款地址："),
            ("Submitted Transaction Hash:", "提交的交易哈希："),
            ("Resolution Steps", "处理建议"),
        ],
        "ko": [("Verification Failed", "검증 실패"), ("Payment Verification Issue", "결제 검증 문제"), ("Order Information", "주문 정보")],
        "ja": [("Verification Failed", "確認失敗"), ("Payment Verification Issue", "支払い確認の問題"), ("Order Information", "注文情報")],
        "es": [("Verification Failed", "Verificación fallida"), ("Payment Verification Issue", "Problema de verificación del pago"), ("Order Information", "Información del pedido")],
        "fr": [("Verification Failed", "Vérification échouée"), ("Payment Verification Issue", "Problème de vérification du paiement"), ("Order Information", "Informations de la commande")],
        "ru": [("Verification Failed", "Проверка не пройдена"), ("Payment Verification Issue", "Проблема с проверкой платежа"), ("Order Information", "Информация о заказе")],
        "pt": [("Verification Failed", "Verificação falhou"), ("Payment Verification Issue", "Problema na verificação do pagamento"), ("Order Information", "Informações do pedido")],
    },
}


def _localize_email_template(template: str, locale: SupportedLocale, kind: str) -> str:
    if locale == "en":
        return template

    localized = template.replace(
        '<html lang="en">',
        f'<html lang="{EMAIL_LANG_TAGS.get(locale, "en")}">',
    )

    replacements = []
    replacements.extend(EMAIL_GLOBAL_REPLACEMENTS.get(locale, []))
    replacements.extend(EMAIL_TEMPLATE_REPLACEMENTS.get(kind, {}).get(locale, []))

    for source, target in sorted(replacements, key=lambda item: len(item[0]), reverse=True):
        localized = localized.replace(source, target)

    return localized


# ========== Base Email Styles ==========
BASE_STYLES = """
<style>
    /* Reset & Base */
    body, html {
        margin: 0;
        padding: 0;
        font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
        font-size: 16px;
        line-height: 1.6;
        color: #1a1a1a;
        background-color: #f8f9fa;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
    }
    
    /* Container */
    .email-wrapper {
        max-width: 640px;
        margin: 0 auto;
        padding: 40px 20px;
    }
    
    .email-container {
        background-color: #ffffff;
        border-radius: 16px;
        box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);
        overflow: hidden;
    }
    
    /* Header */
    .email-header {
        background: linear-gradient(135deg, #0d1117 0%, #161b22 100%);
        padding: 32px 40px;
        text-align: center;
    }
    
    .logo-container {
        margin-bottom: 8px;
    }
    
    .logo-img {
        height: 48px;
        width: auto;
    }
    
    .tagline {
        color: #8b949e;
        font-size: 13px;
        letter-spacing: 0.5px;
        margin: 0;
    }
    
    /* Body */
    .email-body {
        padding: 40px;
    }
    
    /* Typography */
    h1 {
        font-size: 28px;
        font-weight: 600;
        color: #0d1117;
        margin: 0 0 24px 0;
        letter-spacing: -0.5px;
    }
    
    h2 {
        font-size: 20px;
        font-weight: 600;
        color: #0d1117;
        margin: 0 0 16px 0;
    }
    
    p {
        margin: 0 0 16px 0;
        color: #24292f;
    }
    
    .text-muted {
        color: #656d76;
    }
    
    .text-small {
        font-size: 14px;
    }
    
    .text-accent {
        color: #238636;
        font-weight: 600;
    }
    
    /* Cards */
    .info-card {
        background: linear-gradient(135deg, #f6f8fa 0%, #f0f3f6 100%);
        border: 1px solid #d0d7de;
        border-radius: 12px;
        padding: 24px;
        margin: 24px 0;
    }
    
    .credentials-card {
        background: linear-gradient(135deg, #0d1117 0%, #161b22 100%);
        border-radius: 12px;
        padding: 24px;
        margin: 24px 0;
    }
    
    .credentials-card .label {
        color: #7ee787;
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.5px;
        text-transform: uppercase;
        margin-bottom: 4px;
    }
    
    .credentials-card .value {
        color: #ffffff;
        font-family: 'SF Mono', 'Consolas', 'Liberation Mono', Menlo, monospace;
        font-size: 18px;
        font-weight: 500;
        word-break: break-all;
    }
    
    .success-card {
        background: linear-gradient(135deg, #dafbe1 0%, #aceebb 100%);
        border: 1px solid #2da44e;
        border-radius: 12px;
        padding: 24px;
        margin: 24px 0;
    }
    
    .error-card {
        background: linear-gradient(135deg, #ffebe9 0%, #ffc1ba 100%);
        border: 1px solid #cf222e;
        border-radius: 12px;
        padding: 24px;
        margin: 24px 0;
    }
    
    .warning-card {
        background: linear-gradient(135deg, #fff8c5 0%, #fae17d 100%);
        border: 1px solid #bf8700;
        border-radius: 12px;
        padding: 20px;
        margin: 24px 0;
    }
    
    /* Data Table */
    .data-table {
        width: 100%;
        border-collapse: collapse;
    }
    
    .data-table tr {
        border-bottom: 1px solid #d0d7de;
    }
    
    .data-table tr:last-child {
        border-bottom: none;
    }
    
    .data-table td {
        padding: 12px 0;
        vertical-align: top;
    }
    
    .data-table .label-cell {
        color: #656d76;
        font-size: 14px;
        width: 40%;
    }
    
    .data-table .value-cell {
        color: #0d1117;
        font-weight: 500;
        text-align: right;
    }
    
    /* Buttons */
    .btn-primary {
        display: inline-block;
        background: linear-gradient(135deg, #238636 0%, #2ea043 100%);
        color: #ffffff !important;
        text-decoration: none;
        padding: 16px 32px;
        border-radius: 8px;
        font-weight: 600;
        font-size: 16px;
        letter-spacing: 0.3px;
        text-align: center;
        box-shadow: 0 4px 12px rgba(35, 134, 54, 0.25);
        transition: all 0.2s ease;
    }
    
    .btn-primary:hover {
        background: linear-gradient(135deg, #2ea043 0%, #3fb950 100%);
        box-shadow: 0 6px 16px rgba(35, 134, 54, 0.35);
    }
    
    .btn-center {
        text-align: center;
        margin: 32px 0;
    }
    
    /* Divider */
    .divider {
        height: 1px;
        background: linear-gradient(90deg, transparent, #d0d7de, transparent);
        margin: 32px 0;
    }
    
    /* Footer */
    .email-footer {
        background-color: #f6f8fa;
        padding: 32px 40px;
        border-top: 1px solid #d0d7de;
    }
    
    .footer-content {
        text-align: center;
    }
    
    .footer-logo {
        height: 24px;
        margin-bottom: 16px;
    }
    
    .footer-links {
        margin-bottom: 16px;
    }
    
    .footer-links a {
        color: #0969da;
        text-decoration: none;
        font-size: 14px;
        margin: 0 12px;
    }
    
    .footer-legal {
        font-size: 12px;
        color: #656d76;
        line-height: 1.8;
    }
    
    .footer-legal p {
        margin: 4px 0;
        color: #656d76;
    }
    
    /* Status Badge */
    .status-badge {
        display: inline-block;
        padding: 8px 16px;
        border-radius: 20px;
        font-size: 14px;
        font-weight: 600;
        letter-spacing: 0.3px;
    }
    
    .status-success {
        background-color: #dafbe1;
        color: #1a7f37;
    }
    
    .status-error {
        background-color: #ffebe9;
        color: #cf222e;
    }
    
    .status-pending {
        background-color: #fff8c5;
        color: #9a6700;
    }
    
    /* Code/Hash Display */
    .code-display {
        background-color: #f6f8fa;
        border: 1px solid #d0d7de;
        border-radius: 6px;
        padding: 12px 16px;
        font-family: 'SF Mono', 'Consolas', 'Liberation Mono', Menlo, monospace;
        font-size: 13px;
        word-break: break-all;
        color: #0d1117;
    }
    
    /* Steps List */
    .steps-list {
        padding-left: 0;
        margin: 16px 0;
        counter-reset: step-counter;
    }
    
    .steps-list li {
        list-style: none;
        position: relative;
        padding-left: 36px;
        margin-bottom: 12px;
        counter-increment: step-counter;
    }
    
    .steps-list li::before {
        content: counter(step-counter);
        position: absolute;
        left: 0;
        width: 24px;
        height: 24px;
        background: #0969da;
        color: #ffffff;
        border-radius: 50%;
        text-align: center;
        font-size: 12px;
        font-weight: 600;
        line-height: 24px;
    }
    
    /* Responsive */
    @media only screen and (max-width: 600px) {
        .email-wrapper {
            padding: 20px 12px;
        }
        .email-header,
        .email-body,
        .email-footer {
            padding: 24px 20px;
        }
        h1 {
            font-size: 24px;
        }
    }
</style>
"""


# ========== Email Templates ==========

# Account Creation Email Template
ACCOUNT_EMAIL_TEMPLATE = f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to {COMPANY_NAME}</title>
    {BASE_STYLES}
</head>
<body>
    <div class="email-wrapper">
        <div class="email-container">
            <div class="email-header">
                <div class="logo-container">
                    <img src="{{{{ logo_url }}}}" alt="{COMPANY_NAME}" class="logo-img">
                </div>
                <p class="tagline">{COMPANY_TAGLINE}</p>
            </div>
            
            <div class="email-body">
                <h1>Welcome to {COMPANY_NAME}</h1>
                
                <p>Dear <strong>{{{{ name }}}}</strong>,</p>
                
                <p>Thank you for choosing {COMPANY_NAME}. Your account has been successfully provisioned and is ready for immediate access. Below you will find your secure login credentials.</p>
                
                <div class="credentials-card">
                    <div style="margin-bottom: 16px;">
                        <div class="label">Account Email</div>
                        <div class="value">{{{{ username }}}}</div>
                    </div>
                    <div>
                        <div class="label">Temporary Password</div>
                        <div class="value">{{{{ password }}}}</div>
                    </div>
                </div>
                
                <div class="warning-card">
                    <p style="margin: 0; color: #9a6700;"><strong>Security Notice:</strong> For your protection, please change your password immediately upon first login. This temporary password will expire within 24 hours.</p>
                </div>
                
                <div class="info-card">
                    <h2 style="margin-top: 0;">Subscription Details</h2>
                    <table class="data-table">
                        <tr>
                            <td class="label-cell">Plan Type</td>
                            <td class="value-cell">{{{{ plan_name }}}}</td>
                        </tr>
                        <tr>
                            <td class="label-cell">Valid Until</td>
                            <td class="value-cell">{{{{ expire_date }}}}</td>
                        </tr>
                        <tr>
                            <td class="label-cell">Access Level</td>
                            <td class="value-cell">Full Platform Access</td>
                        </tr>
                    </table>
                </div>
                
                <div class="btn-center">
                    <a href="{{{{ system_url }}}}" class="btn-primary">Access Your Dashboard</a>
                </div>
                
                <div class="divider"></div>
                
                <p class="text-muted text-small">Should you require any assistance or have questions regarding your account, our dedicated support team is available to help.</p>
                
                <p class="text-small">
                    <strong>Support Channels:</strong><br>
                    Email: <a href="mailto:{SUPPORT_EMAIL}" style="color: #0969da;">{SUPPORT_EMAIL}</a><br>
                    Telegram: <a href="https://t.me/heideger_support" style="color: #0969da;">{SUPPORT_TELEGRAM}</a>
                </p>
            </div>
            
            <div class="email-footer">
                <div class="footer-content">
                    <img src="{{{{ logo_url }}}}" alt="{COMPANY_NAME}" class="footer-logo">
                    <div class="footer-links">
                        <a href="{{{{ website_url }}}}">Website</a>
                        <a href="{{{{ website_url }}}}/docs">Documentation</a>
                        <a href="{{{{ website_url }}}}/privacy">Privacy Policy</a>
                        <a href="{{{{ website_url }}}}/terms">Terms of Service</a>
                        <a href="{{{{ website_url }}}}/compliance">Compliance</a>
                    </div>
                    <div class="footer-legal">
                        <p>&copy; {CURRENT_YEAR} {COMPANY_NAME}. All rights reserved.</p>
                        <p>This is an automated message. Please do not reply directly to this email.</p>
                        <p>If you did not create this account, please contact us immediately.</p>
                    </div>
                </div>
            </div>
        </div>
    </div>
</body>
</html>
"""


# Password Reset Email Template
PASSWORD_RESET_EMAIL_TEMPLATE = f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Password Reset Request - {COMPANY_NAME}</title>
    {BASE_STYLES}
</head>
<body>
    <div class="email-wrapper">
        <div class="email-container">
            <div class="email-header">
                <div class="logo-container">
                    <img src="{{{{ logo_url }}}}" alt="{COMPANY_NAME}" class="logo-img">
                </div>
                <p class="tagline">{COMPANY_TAGLINE}</p>
            </div>
            
            <div class="email-body">
                <h1>Password Reset Request</h1>
                
                <p>We received a request to reset the password associated with your {COMPANY_NAME} account.</p>
                
                <p>Click the button below to proceed with resetting your password:</p>
                
                <div class="btn-center">
                    <a href="{{{{ reset_url }}}}" class="btn-primary">Reset Your Password</a>
                </div>
                
                <p class="text-muted text-small">Alternatively, you may copy and paste the following URL into your browser:</p>
                
                <div class="code-display">{{{{ reset_url }}}}</div>
                
                <div class="warning-card">
                    <p style="margin: 0; color: #9a6700;"><strong>Important:</strong> This password reset link will expire in <strong>{{{{ expire_minutes }}}} minutes</strong>. If you did not initiate this request, please disregard this email and your password will remain unchanged.</p>
                </div>
                
                <div class="divider"></div>
                
                <p class="text-muted text-small">For security purposes, this request was initiated from your registered email address. If you have concerns about your account security, please contact our support team immediately.</p>
            </div>
            
            <div class="email-footer">
                <div class="footer-content">
                    <img src="{{{{ logo_url }}}}" alt="{COMPANY_NAME}" class="footer-logo">
                    <div class="footer-links">
                        <a href="{{{{ website_url }}}}">Website</a>
                        <a href="{{{{ website_url }}}}/privacy">Privacy Policy</a>
                        <a href="{{{{ website_url }}}}/terms">Terms of Service</a>
                        <a href="{{{{ website_url }}}}/compliance">Compliance</a>
                    </div>
                    <div class="footer-legal">
                        <p>&copy; {CURRENT_YEAR} {COMPANY_NAME}. All rights reserved.</p>
                        <p>This is an automated security notification. Please do not reply directly to this email.</p>
                    </div>
                </div>
            </div>
        </div>
    </div>
</body>
</html>
"""


# Subscription Renewal Email Template
RENEWAL_EMAIL_TEMPLATE = f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Subscription Renewed - {COMPANY_NAME}</title>
    {BASE_STYLES}
</head>
<body>
    <div class="email-wrapper">
        <div class="email-container">
            <div class="email-header">
                <div class="logo-container">
                    <img src="{{{{ logo_url }}}}" alt="{COMPANY_NAME}" class="logo-img">
                </div>
                <p class="tagline">{COMPANY_TAGLINE}</p>
            </div>
            
            <div class="email-body">
                <h1>Subscription Successfully Renewed</h1>
                
                <p>Dear <strong>{{{{ name }}}}</strong>,</p>
                
                <p>Thank you for your continued trust in {COMPANY_NAME}. We are pleased to confirm that your subscription has been successfully renewed.</p>
                
                <div class="success-card">
                    <p style="margin: 0; color: #1a7f37;"><strong>Payment Confirmed</strong> — Your subscription is now active and ready to use.</p>
                </div>
                
                <div class="info-card">
                    <h2 style="margin-top: 0;">Subscription Details</h2>
                    <table class="data-table">
                        <tr>
                            <td class="label-cell">Plan Type</td>
                            <td class="value-cell">{{{{ plan_name }}}}</td>
                        </tr>
                        <tr>
                            <td class="label-cell">Valid Until</td>
                            <td class="value-cell">{{{{ expire_date }}}}</td>
                        </tr>
                        <tr>
                            <td class="label-cell">Status</td>
                            <td class="value-cell"><span class="status-badge status-success">Active</span></td>
                        </tr>
                    </table>
                </div>
                
                <p>You may continue to use your existing credentials to access the platform. No action is required on your part.</p>
                
                <div class="btn-center">
                    <a href="{{{{ system_url }}}}" class="btn-primary">Continue to Dashboard</a>
                </div>
                
                <div class="divider"></div>
                
                <p class="text-muted text-small">We appreciate your loyalty and look forward to continuing to serve your institutional options analysis needs.</p>
            </div>
            
            <div class="email-footer">
                <div class="footer-content">
                    <img src="{{{{ logo_url }}}}" alt="{COMPANY_NAME}" class="footer-logo">
                    <div class="footer-links">
                        <a href="{{{{ website_url }}}}">Website</a>
                        <a href="{{{{ website_url }}}}/docs">Documentation</a>
                        <a href="{{{{ website_url }}}}/privacy">Privacy Policy</a>
                        <a href="{{{{ website_url }}}}/compliance">Compliance</a>
                    </div>
                    <div class="footer-legal">
                        <p>&copy; {CURRENT_YEAR} {COMPANY_NAME}. All rights reserved.</p>
                        <p>This is an automated confirmation. Please do not reply directly to this email.</p>
                    </div>
                </div>
            </div>
        </div>
    </div>
</body>
</html>
"""


# Refund Notification Email Template
REFUND_EMAIL_TEMPLATE = f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Refund Notification - {COMPANY_NAME}</title>
    {BASE_STYLES}
</head>
<body>
    <div class="email-wrapper">
        <div class="email-container">
            <div class="email-header">
                <div class="logo-container">
                    <img src="{{{{ logo_url }}}}" alt="{COMPANY_NAME}" class="logo-img">
                </div>
                <p class="tagline">{COMPANY_TAGLINE}</p>
            </div>
            
            <div class="email-body">
                <h1>Refund Notification</h1>
                
                <p>This email confirms the status of your refund request for the following order:</p>
                
                <div class="info-card">
                    <h2 style="margin-top: 0;">Refund Summary</h2>
                    <table class="data-table">
                        <tr>
                            <td class="label-cell">Order Reference</td>
                            <td class="value-cell">{{{{ order_no }}}}</td>
                        </tr>
                        <tr>
                            <td class="label-cell">Status</td>
                            <td class="value-cell">{{{{ status_text }}}}</td>
                        </tr>
                        <tr>
                            <td class="label-cell">Refund Amount</td>
                            <td class="value-cell text-accent">${{{{ net_amount }}}} USD</td>
                        </tr>
                        <tr>
                            <td class="label-cell">Processing Fee</td>
                            <td class="value-cell">${{{{ fee_amount }}}} USD</td>
                        </tr>
                    </table>
                </div>
                
                {{% if note %}}
                <div class="info-card">
                    <p style="margin: 0;"><strong>Additional Notes:</strong> {{{{ note }}}}</p>
                </div>
                {{% endif %}}
                
                <p class="text-muted text-small">Please allow 3-5 business days for the refund to be processed and reflected in your original payment method. Processing times may vary depending on your financial institution.</p>
                
                <div class="divider"></div>
                
                <p class="text-small">If you have any questions regarding this refund, please contact our support team:</p>
                <p class="text-small">
                    Email: <a href="mailto:{SUPPORT_EMAIL}" style="color: #0969da;">{SUPPORT_EMAIL}</a><br>
                    Telegram: <a href="https://t.me/heideger_support" style="color: #0969da;">{SUPPORT_TELEGRAM}</a>
                </p>
            </div>
            
            <div class="email-footer">
                <div class="footer-content">
                    <img src="{{{{ logo_url }}}}" alt="{COMPANY_NAME}" class="footer-logo">
                    <div class="footer-links">
                        <a href="{{{{ website_url }}}}">Website</a>
                        <a href="{{{{ website_url }}}}/refund">Refund Policy</a>
                        <a href="{{{{ website_url }}}}/terms">Terms of Service</a>
                        <a href="{{{{ website_url }}}}/compliance">Compliance</a>
                    </div>
                    <div class="footer-legal">
                        <p>&copy; {CURRENT_YEAR} {COMPANY_NAME}. All rights reserved.</p>
                        <p>This is an automated notification. Please do not reply directly to this email.</p>
                    </div>
                </div>
            </div>
        </div>
    </div>
</body>
</html>
"""


# Payment Verification Success Email Template
PAYMENT_VERIFIED_EMAIL_TEMPLATE = f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Payment Verified - {COMPANY_NAME}</title>
    {BASE_STYLES}
</head>
<body>
    <div class="email-wrapper">
        <div class="email-container">
            <div class="email-header">
                <div class="logo-container">
                    <img src="{{{{ logo_url }}}}" alt="{COMPANY_NAME}" class="logo-img">
                </div>
                <p class="tagline">{COMPANY_TAGLINE}</p>
            </div>
            
            <div class="email-body">
                <div style="text-align: center; margin-bottom: 24px;">
                    <span class="status-badge status-success">Payment Verified</span>
                </div>
                
                <h1 style="text-align: center;">Transaction Confirmed</h1>
                
                <p>Dear <strong>{{{{ name }}}}</strong>,</p>
                
                <p>We are pleased to confirm that your payment has been successfully verified and processed. Your account credentials will be delivered in a separate email shortly.</p>
                
                <div class="success-card">
                    <p style="margin: 0; color: #1a7f37;">{{{{ verify_message }}}}</p>
                </div>
                
                <div class="info-card">
                    <h2 style="margin-top: 0;">Transaction Details</h2>
                    <table class="data-table">
                        <tr>
                            <td class="label-cell">Order Reference</td>
                            <td class="value-cell">{{{{ order_no }}}}</td>
                        </tr>
                        <tr>
                            <td class="label-cell">Subscription Plan</td>
                            <td class="value-cell">{{{{ plan_name }}}}</td>
                        </tr>
                        <tr>
                            <td class="label-cell">Order Amount</td>
                            <td class="value-cell">${{{{ amount }}}} USD</td>
                        </tr>
                        <tr>
                            <td class="label-cell">Amount Received</td>
                            <td class="value-cell text-accent">{{{{ received_amount }}}} USDT</td>
                        </tr>
                        <tr>
                            <td class="label-cell">Verification Time</td>
                            <td class="value-cell">{{{{ verify_time }}}}</td>
                        </tr>
                    </table>
                </div>
                
                <p class="text-muted text-small"><strong>Transaction Hash:</strong></p>
                <div class="code-display">{{{{ tx_hash }}}}</div>
                
                <div class="divider"></div>
                
                <p class="text-muted text-small">This confirmation serves as your official payment receipt. Please retain this email for your records. Your account access credentials will be sent to this email address within the next few minutes.</p>
            </div>
            
            <div class="email-footer">
                <div class="footer-content">
                    <img src="{{{{ logo_url }}}}" alt="{COMPANY_NAME}" class="footer-logo">
                    <div class="footer-links">
                        <a href="{{{{ website_url }}}}">Website</a>
                        <a href="{{{{ website_url }}}}/docs">Documentation</a>
                        <a href="{{{{ website_url }}}}/privacy">Privacy Policy</a>
                        <a href="{{{{ website_url }}}}/compliance">Compliance</a>
                    </div>
                    <div class="footer-legal">
                        <p>&copy; {CURRENT_YEAR} {COMPANY_NAME}. All rights reserved.</p>
                        <p>This is an automated transaction confirmation. Please do not reply directly to this email.</p>
                    </div>
                </div>
            </div>
        </div>
    </div>
</body>
</html>
"""


# Payment Verification Failed Email Template
PAYMENT_FAILED_EMAIL_TEMPLATE = f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Payment Verification Issue - {COMPANY_NAME}</title>
    {BASE_STYLES}
</head>
<body>
    <div class="email-wrapper">
        <div class="email-container">
            <div class="email-header">
                <div class="logo-container">
                    <img src="{{{{ logo_url }}}}" alt="{COMPANY_NAME}" class="logo-img">
                </div>
                <p class="tagline">{COMPANY_TAGLINE}</p>
            </div>
            
            <div class="email-body">
                <div style="text-align: center; margin-bottom: 24px;">
                    <span class="status-badge status-error">Verification Failed</span>
                </div>
                
                <h1 style="text-align: center;">Payment Verification Issue</h1>
                
                <p>Dear <strong>{{{{ name }}}}</strong>,</p>
                
                <p>We regret to inform you that we were unable to verify the payment information you submitted. Please review the details below and take the necessary corrective action.</p>
                
                <div class="error-card">
                    <p style="margin: 0; color: #cf222e;"><strong>Reason:</strong> {{{{ error_message }}}}</p>
                </div>
                
                <div class="info-card">
                    <h2 style="margin-top: 0;">Order Information</h2>
                    <table class="data-table">
                        <tr>
                            <td class="label-cell">Order Reference</td>
                            <td class="value-cell">{{{{ order_no }}}}</td>
                        </tr>
                        <tr>
                            <td class="label-cell">Expected Amount</td>
                            <td class="value-cell">${{{{ amount }}}} USD</td>
                        </tr>
                        <tr>
                            <td class="label-cell">Order Created</td>
                            <td class="value-cell">{{{{ order_time }}}}</td>
                        </tr>
                    </table>
                </div>
                
                <p class="text-muted text-small"><strong>Payment Address:</strong></p>
                <div class="code-display">{{{{ payment_address }}}}</div>
                
                <p class="text-muted text-small" style="margin-top: 16px;"><strong>Submitted Transaction Hash:</strong></p>
                <div class="code-display">{{{{ tx_hash }}}}</div>
                
                <div class="info-card">
                    <h2 style="margin-top: 0;">Resolution Steps</h2>
                    <ol class="steps-list">
                        <li>Verify that you transferred exactly <strong>{{{{ amount }}}} USDT (TRC20)</strong> to the designated payment address</li>
                        <li>Ensure the submitted transaction hash corresponds to a <strong>USDT transfer</strong> (not TRX or energy delegation)</li>
                        <li>Wait for at least <strong>20 block confirmations</strong> before resubmitting</li>
                        <li>If the issue persists, contact our support team with your order reference number</li>
                    </ol>
                </div>
                
                <div class="divider"></div>
                
                <p class="text-small">If you require assistance, please contact our support team:</p>
                <p class="text-small">
                    Email: <a href="mailto:{SUPPORT_EMAIL}" style="color: #0969da;">{SUPPORT_EMAIL}</a><br>
                    Telegram: <a href="https://t.me/heideger_support" style="color: #0969da;">{SUPPORT_TELEGRAM}</a>
                </p>
            </div>
            
            <div class="email-footer">
                <div class="footer-content">
                    <img src="{{{{ logo_url }}}}" alt="{COMPANY_NAME}" class="footer-logo">
                    <div class="footer-links">
                        <a href="{{{{ website_url }}}}">Website</a>
                        <a href="{{{{ website_url }}}}/docs">Documentation</a>
                        <a href="{{{{ website_url }}}}/terms">Terms of Service</a>
                        <a href="{{{{ website_url }}}}/compliance">Compliance</a>
                    </div>
                    <div class="footer-legal">
                        <p>&copy; {CURRENT_YEAR} {COMPANY_NAME}. All rights reserved.</p>
                        <p>This is an automated notification. Please do not reply directly to this email.</p>
                    </div>
                </div>
            </div>
        </div>
    </div>
</body>
</html>
"""


# ========== Email Sending Functions ==========

def _send_failure_reason(exc: Exception) -> str | None:
    if isinstance(
        exc,
        (
            aiosmtplib.errors.SMTPRecipientRefused,
            aiosmtplib.errors.SMTPRecipientsRefused,
        ),
    ):
        return "recipient_rejected"

    detail = f"{exc.__class__.__name__}: {exc}"
    if SMTP_RATE_LIMIT_TEXT_RE.search(detail):
        return "smtp_rate_limited"
    if SMTP_AUTH_FAILURE_TEXT_RE.search(detail):
        return "smtp_auth_failed"
    if RECIPIENT_REJECTION_TEXT_RE.search(detail):
        return "recipient_rejected"
    return None


async def send_email_result(
    to_email: str,
    subject: str,
    html_content: str,
    text_content: str | None = None,
    headers: dict[str, str] | None = None,
) -> tuple[bool, str | None]:
    """Send an email using SMTP"""
    if _env_flag("LANDING_EMAIL_DRY_RUN"):
        print(f"[DRY-RUN] Email to: {to_email}")
        print(f"[DRY-RUN] Subject: {subject}")
        _write_dry_run_email(to_email, subject, html_content)
        return True, None

    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        print(f"[MOCK] Sending email to: {to_email}")
        print(f"[MOCK] Subject: {subject}")
        print("[MOCK] SMTP not configured, skipping actual send")
        return True, None
    
    try:
        message = MIMEMultipart("alternative")
        message["From"] = settings.FROM_EMAIL or settings.SMTP_USER
        message["To"] = to_email
        message["Subject"] = subject
        for header_name, header_value in (headers or {}).items():
            if header_name and header_value:
                message[header_name] = header_value

        if text_content:
            text_part = MIMEText(text_content, "plain", "utf-8")
            message.attach(text_part)
        html_part = MIMEText(html_content, "html", "utf-8")
        message.attach(html_part)
        
        # 端口 465 使用 SSL/TLS，端口 587 使用 STARTTLS
        use_tls = settings.SMTP_PORT == 465
        start_tls = settings.SMTP_PORT == 587
        
        await aiosmtplib.send(
            message,
            hostname=settings.SMTP_HOST,
            port=settings.SMTP_PORT,
            username=settings.SMTP_USER,
            password=settings.SMTP_PASSWORD,
            use_tls=use_tls,
            start_tls=start_tls
        )
        
        print(f"Email successfully sent to: {to_email}")
        return True, None
        
    except Exception as e:
        print(f"Failed to send email: {e}")
        return False, _send_failure_reason(e)


async def send_email(
    to_email: str,
    subject: str,
    html_content: str,
    text_content: str | None = None,
) -> bool:
    ok, _ = await send_email_result(to_email, subject, html_content, text_content)
    return ok


async def send_account_email(
    to_email: str,
    name: str,
    username: str,
    password: str,
    plan_type: str,
    expire_date: datetime,
    locale: SupportedLocale = "en",
) -> bool:
    """Send account creation email with credentials"""
    template = Template(_localize_email_template(ACCOUNT_EMAIL_TEMPLATE, locale, "account"))
    
    html_content = template.render(
        name=name,
        username=username,
        password=password,
        plan_name=PLAN_NAMES.get(plan_type, plan_type),
        expire_date=expire_date.strftime("%Y-%m-%d"),
        system_url=settings.FRONTEND_URL + "/login",
        logo_url=get_logo_url(),
        website_url=get_website_url()
    )
    
    subject = t(locale, "email.account_created_subject")
    
    return await send_email(to_email, subject, html_content)


async def send_password_reset_email(
    to_email: str,
    reset_url: str,
    expire_minutes: int = 30,
    locale: SupportedLocale = "en",
) -> bool:
    """Send password reset email"""
    template = Template(_localize_email_template(PASSWORD_RESET_EMAIL_TEMPLATE, locale, "password_reset"))
    
    html_content = template.render(
        reset_url=reset_url,
        expire_minutes=expire_minutes,
        logo_url=get_logo_url(),
        website_url=get_website_url()
    )
    
    subject = t(locale, "email.password_reset_subject")
    
    return await send_email(to_email, subject, html_content)


async def send_renewal_email(
    to_email: str,
    name: str,
    plan_type: str,
    expire_date: datetime,
    locale: SupportedLocale = "en",
) -> bool:
    """Send subscription renewal confirmation email"""
    template = Template(_localize_email_template(RENEWAL_EMAIL_TEMPLATE, locale, "renewal"))
    
    html_content = template.render(
        name=name,
        plan_name=PLAN_NAMES.get(plan_type, plan_type),
        expire_date=expire_date.strftime("%Y-%m-%d"),
        system_url=settings.FRONTEND_URL + "/login",
        logo_url=get_logo_url(),
        website_url=get_website_url()
    )
    
    subject = t(locale, "email.renewal_subject")
    
    return await send_email(to_email, subject, html_content)


async def send_refund_email(
    to_email: str,
    order_no: str,
    net_amount: str,
    fee_amount: str,
    status_text: str,
    note: str = "",
    locale: SupportedLocale = "en",
) -> bool:
    """Send refund notification email"""
    template = Template(_localize_email_template(REFUND_EMAIL_TEMPLATE, locale, "refund"))
    html_content = template.render(
        order_no=order_no,
        net_amount=net_amount,
        fee_amount=fee_amount,
        status_text=status_text,
        note=note,
        logo_url=get_logo_url(),
        website_url=get_website_url()
    )
    subject = t(locale, "email.refund_subject", order_no=order_no)
    return await send_email(to_email, subject, html_content)


async def send_payment_verified_email(
    to_email: str,
    name: str,
    order_no: str,
    plan_type: str,
    amount: str,
    received_amount: str,
    tx_hash: str,
    verify_message: str,
    locale: SupportedLocale = "en",
) -> bool:
    """Send payment verification success email"""
    template = Template(_localize_email_template(PAYMENT_VERIFIED_EMAIL_TEMPLATE, locale, "payment_verified"))
    html_content = template.render(
        name=name,
        order_no=order_no,
        plan_name=PLAN_NAMES.get(plan_type, plan_type),
        amount=amount,
        received_amount=received_amount,
        tx_hash=tx_hash,
        verify_time=datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC"),
        verify_message=verify_message,
        logo_url=get_logo_url(),
        website_url=get_website_url()
    )
    subject = t(locale, "email.payment_verified_subject", order_no=order_no)
    return await send_email(to_email, subject, html_content)


async def send_payment_failed_email(
    to_email: str,
    name: str,
    order_no: str,
    amount: str,
    payment_address: str,
    tx_hash: str,
    error_message: str,
    order_time: str,
    locale: SupportedLocale = "en",
) -> bool:
    """Send payment verification failure email"""
    template = Template(_localize_email_template(PAYMENT_FAILED_EMAIL_TEMPLATE, locale, "payment_failed"))
    html_content = template.render(
        name=name,
        order_no=order_no,
        amount=amount,
        payment_address=payment_address,
        tx_hash=tx_hash,
        error_message=error_message,
        order_time=order_time,
        logo_url=get_logo_url(),
        website_url=get_website_url()
    )
    subject = t(locale, "email.payment_failed_subject", order_no=order_no)
    return await send_email(to_email, subject, html_content)
