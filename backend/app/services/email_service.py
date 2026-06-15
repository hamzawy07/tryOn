"""
Outbound email.

In development (no SMTP configured) emails are logged so you can copy the link.
In production, set SMTP_* env vars and messages are sent over SMTP/TLS. Swap in
SendGrid/SES by replacing `_send_smtp` only — callers stay the same.
"""
import os
import smtplib
import logging
from email.mime.text import MIMEText

logger = logging.getLogger(__name__)


def _send_smtp(to_email: str, subject: str, body: str):
    host = os.environ.get("SMTP_HOST")
    port = int(os.environ.get("SMTP_PORT", "587"))
    user = os.environ.get("SMTP_USER")
    password = os.environ.get("SMTP_PASSWORD")
    sender = os.environ.get("MAIL_FROM", user or "no-reply@voski.local")

    msg = MIMEText(body, "plain", "utf-8")
    msg["Subject"] = subject
    msg["From"] = sender
    msg["To"] = to_email

    with smtplib.SMTP(host, port, timeout=15) as server:
        server.starttls()
        if user and password:
            server.login(user, password)
        server.sendmail(sender, [to_email], msg.as_string())


def send_email(to_email: str, subject: str, body: str) -> bool:
    """Returns True if dispatched (or logged in dev). Never raises to the caller."""
    if not os.environ.get("SMTP_HOST"):
        logger.info("[email:dev] To: %s | %s\n%s", to_email, subject, body)
        return True
    try:
        _send_smtp(to_email, subject, body)
        logger.info("Email sent to %s (%s)", to_email, subject)
        return True
    except Exception as exc:  # noqa: BLE001
        logger.error("Failed to send email to %s: %s", to_email, exc)
        return False
