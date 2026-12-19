import 'server-only';
import nodemailer from 'nodemailer';
import { getEnv } from './env';

type Mail = { subject: string; text: string; html?: string };

/**
 * Envía un correo a NOTIFY_EMAIL. NUNCA lanza: si el SMTP falla (o no está
 * configurado) devuelve false y la experiencia de la usuaria sigue intacta.
 */
export async function sendMailSafe(mail: Mail): Promise<boolean> {
  try {
    const env = getEnv();
    if (!env.SMTP_USER || !env.SMTP_APP_PASSWORD || !env.NOTIFY_EMAIL) {
      console.warn('[mailer] SMTP no configurado; se omite el correo');
      return false;
    }
    const transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        // Google muestra la contraseña de aplicación con espacios: los quitamos.
        pass: env.SMTP_APP_PASSWORD.replace(/\s+/g, ''),
      },
      connectionTimeout: 8_000,
      greetingTimeout: 8_000,
      socketTimeout: 10_000,
    });
    await transporter.sendMail({
      from: `"Para Silvana ✦" <${env.SMTP_USER}>`,
      to: env.NOTIFY_EMAIL,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    });
    return true;
  } catch (err) {
    console.error('[mailer] fallo silencioso:', (err as Error).message);
    return false;
  }
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export async function notifySubmission(input: {
  choice: 'SI' | 'NO';
  phone: string;
  submittedAt: Date;
}): Promise<boolean> {
  const when = input.submittedAt.toLocaleString('es-PE', { timeZone: 'America/Lima' });
  const choiceLabel = input.choice === 'SI' ? 'Sí' : 'No';
  const text = [
    '💌 Silvana te dejó su número',
    '',
    `Opción elegida: ${choiceLabel}`,
    `Número: ${input.phone}`,
    `Hora (Lima): ${when}`,
  ].join('\n');
  const html = `
    <div style="font-family:Georgia,serif;background:#1b0910;color:#f4cfcd;padding:28px;border-radius:16px;max-width:480px">
      <h2 style="margin:0 0 12px;color:#e6cf9c">💌 Silvana te dejó su número</h2>
      <p style="margin:4px 0">Opción elegida: <b>${esc(choiceLabel)}</b></p>
      <p style="margin:4px 0;font-size:22px">Número: <b>${esc(input.phone)}</b></p>
      <p style="margin:12px 0 0;opacity:.7;font-size:13px">${esc(when)} (hora de Lima)</p>
    </div>`;
  return sendMailSafe({ subject: `💌 Silvana respondió (${choiceLabel}) — ${input.phone}`, text, html });
}
