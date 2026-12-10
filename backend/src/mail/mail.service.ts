import { Injectable, Logger } from '@nestjs/common';
import { createTransport } from 'nodemailer';

/**
 * Envío de correo por SMTP. Con SMTP_HOST definido usa ese servidor (en desarrollo,
 * un servidor de pruebas local como Mailpit, puerto 1025); sin él, escribe el mensaje en la consola de la API.
 */
@Injectable()
export class MailService {
  private log = new Logger('Mail');
  private from = process.env.MAIL_FROM ?? 'Taskly <no-reply@taskly.test>';
  private transport = process.env.SMTP_HOST
    ? createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT ?? 1025),
        secure: false,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
      })
    : null;

  async send(to: string, subject: string, text: string): Promise<void> {
    if (!this.transport) {
      this.log.log(`SMTP no configurado. Correo para ${to}\n  Asunto: ${subject}\n  ${text.replace(/\n/g, '\n  ')}`);
      return;
    }
    try {
      await this.transport.sendMail({ from: this.from, to, subject, text });
    } catch (e) {
      this.log.error(`No se pudo enviar el correo a ${to}: ${(e as Error).message}`);
    }
  }
}
