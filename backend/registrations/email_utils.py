import os
import logging
from django.conf import settings

logger = logging.getLogger(__name__)


def send_confirmation_email(registration, event):
    """Send registration confirmation via SendGrid API or Mailpit SMTP."""
    if not registration.email:
        return

    subject = f'Registration Confirmed – {event.name}'
    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="margin:0;padding:0;background:#f4f4f5;font-family:Inter,Arial,sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 0;">
        <tr><td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">

            <!-- Header -->
            <tr>
              <td style="background:#6366f1;padding:32px 40px;text-align:center;">
                <h1 style="color:#ffffff;margin:0;font-size:24px;font-weight:700;">🎉 You're Registered!</h1>
                <p style="color:rgba(255,255,255,0.85);margin:8px 0 0;font-size:15px;">{event.name}</p>
              </td>
            </tr>

            <!-- Body -->
            <tr>
              <td style="padding:32px 40px;">
                <p style="color:#374151;font-size:15px;margin:0 0 24px;">Hi <strong>{registration.name}</strong>,</p>
                <p style="color:#374151;font-size:15px;margin:0 0 24px;">
                  Your registration has been confirmed. Here are your details:
                </p>

                <!-- Details box -->
                <table width="100%" cellpadding="0" cellspacing="0"
                  style="background:#f9fafb;border-radius:8px;border:1px solid #e5e7eb;margin-bottom:24px;">
                  <tr>
                    <td style="padding:20px 24px;">
                      <table width="100%" cellpadding="6" cellspacing="0">
                        <tr>
                          <td style="color:#6b7280;font-size:13px;width:140px;">Registration ID</td>
                          <td style="color:#111827;font-size:13px;font-family:monospace;font-weight:600;">{registration.registration_id}</td>
                        </tr>
                        <tr>
                          <td style="color:#6b7280;font-size:13px;">Event</td>
                          <td style="color:#111827;font-size:13px;font-weight:600;">{event.name}</td>
                        </tr>
                        <tr>
                          <td style="color:#6b7280;font-size:13px;">Date</td>
                          <td style="color:#111827;font-size:13px;">{event.date}</td>
                        </tr>
                        <tr>
                          <td style="color:#6b7280;font-size:13px;">Time</td>
                          <td style="color:#111827;font-size:13px;">{event.start_time} – {event.end_time}</td>
                        </tr>
                        <tr>
                          <td style="color:#6b7280;font-size:13px;">Venue</td>
                          <td style="color:#111827;font-size:13px;">{event.venue or 'Online'}</td>
                        </tr>
                        <tr>
                          <td style="color:#6b7280;font-size:13px;">Ticket</td>
                          <td style="color:#111827;font-size:13px;">{registration.ticket_category.name if registration.ticket_category else 'General'}</td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>

                <p style="color:#6b7280;font-size:13px;margin:0;">
                  Please save your Registration ID for future reference.<br>
                  For any queries, contact: <a href="mailto:{event.contact_email}" style="color:#6366f1;">{event.contact_email}</a>
                </p>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="background:#f9fafb;padding:20px 40px;text-align:center;border-top:1px solid #e5e7eb;">
                <p style="color:#9ca3af;font-size:12px;margin:0;">
                  Sent by <strong>EventHub</strong> · This is an automated email, please do not reply.
                </p>
              </td>
            </tr>

          </table>
        </td></tr>
      </table>
    </body>
    </html>
    """

    plain_text = (
        f"Hi {registration.name},\n\n"
        f"Your registration for {event.name} is confirmed.\n\n"
        f"Registration ID: {registration.registration_id}\n"
        f"Date: {event.date} | {event.start_time} – {event.end_time}\n"
        f"Venue: {event.venue or 'Online'}\n"
        f"Ticket: {registration.ticket_category.name if registration.ticket_category else 'General'}\n\n"
        f"Contact: {event.contact_email}"
    )

    provider = settings.EMAIL_PROVIDER

    if provider == 'sendgrid':
        _send_via_sendgrid(
            to_email=registration.email,
            subject=subject,
            html_content=html_content,
            plain_text=plain_text,
        )
    else:
        _send_via_smtp(
            to_email=registration.email,
            subject=subject,
            html_content=html_content,
            plain_text=plain_text,
        )


def _send_via_sendgrid(to_email, subject, html_content, plain_text):
    try:
        from sendgrid import SendGridAPIClient
        from sendgrid.helpers.mail import Mail, Content, MimeType

        message = Mail(
            from_email=settings.DEFAULT_FROM_EMAIL,
            to_emails=to_email,
            subject=subject,
        )
        message.add_content(Content(MimeType.text, plain_text))
        message.add_content(Content(MimeType.html, html_content))

        sg = SendGridAPIClient(settings.SENDGRID_API_KEY)
        response = sg.send(message)
        if response.status_code >= 400:
            logger.error('SendGrid rejected confirmation email to %s (HTTP %s): %s',
                         to_email, response.status_code, response.body)
        else:
            logger.info('SendGrid accepted confirmation email to %s (HTTP %s)',
                        to_email, response.status_code)
    except Exception as e:
        logger.exception('SendGrid failed to send confirmation email to %s: %s', to_email, e)


def _send_via_smtp(to_email, subject, html_content, plain_text):
    try:
        from django.core.mail import EmailMultiAlternatives
        msg = EmailMultiAlternatives(
            subject=subject,
            body=plain_text,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[to_email],
        )
        msg.attach_alternative(html_content, 'text/html')
        msg.send()
        logger.info('SMTP accepted confirmation email to %s', to_email)
    except Exception as e:
        logger.exception('SMTP failed to send confirmation email to %s: %s', to_email, e)
