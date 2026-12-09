import logging
import smtplib
from email.message import EmailMessage
from email.utils import formataddr

from app.core.config import get_settings

logger = logging.getLogger("stockflow.email")


def send_password_reset_email(recipient_email: str, recipient_name: str, reset_link: str) -> bool:
    """
    Send a password reset email via Google SMTP (STARTTLS on port 587).
    Returns True if sent, False if SMTP is not configured or delivery fails.
    """
    settings = get_settings()

    if not settings.smtp_configured:
        logger.warning(
            "Google SMTP is not configured (missing SMTP_USERNAME, SMTP_PASSWORD, or SMTP_FROM_EMAIL). "
            "Password reset email was NOT sent. Configure Google SMTP in backend/.env to enable email delivery."
        )
        return False

    msg = EmailMessage()
    msg["Subject"] = f"{settings.APP_NAME} — Reset Your Password"
    msg["From"] = formataddr((settings.SMTP_FROM_NAME, settings.SMTP_FROM_EMAIL))
    msg["To"] = recipient_email

    plain_text = (
        f"Hello {recipient_name},\n\n"
        f"We received a request to reset your {settings.APP_NAME} password.\n"
        f"Use the link below to set a new password (valid for {settings.PASSWORD_RESET_TOKEN_EXPIRES_MINUTES} minutes):\n\n"
        f"{reset_link}\n\n"
        "If you did not request this change, you can safely ignore this email.\n\n"
        f"— {settings.APP_NAME} Security"
    )

    html_content = f"""
    <!DOCTYPE html>
    <html>
      <body style="margin:0;padding:24px;background-color:#0b0f19;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#e2e8f0;">
        <div style="max-width:520px;margin:0 auto;background-color:#111827;border:1px solid #1f2937;border-radius:12px;padding:32px;">
          <div style="font-size:20px;font-weight:700;color:#ffffff;margin-bottom:8px;">
            {settings.APP_NAME}
          </div>
          <p style="font-size:15px;line-height:1.6;color:#cbd5e1;margin:0 0 16px;">
            Hello {recipient_name},
          </p>
          <p style="font-size:15px;line-height:1.6;color:#cbd5e1;margin:0 0 24px;">
            We received a request to reset your password. Click the button below to choose a new password.
            This link expires in <strong>{settings.PASSWORD_RESET_TOKEN_EXPIRES_MINUTES} minutes</strong> and can only be used once.
          </p>
          <div style="margin:28px 0;">
            <a href="{reset_link}"
               style="display:inline-block;background-color:#6366f1;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 24px;border-radius:8px;">
              Reset Password
            </a>
          </div>
          <p style="font-size:13px;line-height:1.5;color:#94a3b8;margin:0 0 12px;">
            Or copy and paste this link into your browser:
          </p>
          <p style="font-size:12px;word-break:break-all;color:#818cf8;margin:0 0 24px;">
            {reset_link}
          </p>
          <hr style="border:none;border-top:1px solid #1f2937;margin:24px 0;" />
          <p style="font-size:12px;color:#64748b;margin:0;">
            If you didn't request a password reset, you can safely ignore this email.
          </p>
        </div>
      </body>
    </html>
    """

    msg.set_content(plain_text)
    msg.add_alternative(html_content, subtype="html")

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            server.send_message(msg)
        return True
    except Exception as exc:
        logger.error("Failed to send password reset email via Google SMTP: %s", exc)
        return False
