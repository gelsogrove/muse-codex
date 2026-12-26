import { createTransport } from 'nodemailer';
import { isEmail } from '../../../shared/emailAddress';
import { type Mailer, MailNotSent } from '../../../ports/mailer';
import { EMAIL } from '../../../shared/museumContacts';
import { translate } from '../../../shared/translate';

// The port of SMTP encrypted from the start.
const IMPLICIT_TLS_PORT = 465;

/** Undefined without SMTP_HOST: no email is sent. A mail service half configured stops the start. */
export function createSmtpMailer(env: NodeJS.ProcessEnv, transport = createTransport): Mailer | undefined {
  const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASSWORD: pass, MAIL_FROM: from } = env;
  if (!host) {
    console.log('SMTP_HOST is not set: no email is sent');
    return undefined;
  }
  const port = Number(env.SMTP_PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('SMTP_PORT is not a port number: see README.md');
  }
  if (!isEmail(from)) {
    throw new Error('MAIL_FROM is not an email address: see README.md');
  }

  if (Boolean(user) !== Boolean(pass)) {
    throw new Error('SMTP_USER and SMTP_PASSWORD go together: see README.md');
  }

  const secure = port === IMPLICIT_TLS_PORT;
  const transporter = transport({
    host,
    port,
    secure,
    // With a password, never in the clear.
    requireTLS: Boolean(user) && !secure,
    auth: user ? { user, pass } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    dnsTimeout: 10_000,
  });

  return {
    send: async ({ to, subject, text, attachment }) => {
      try {
        await transporter.sendMail({
          from: { name: translate('it', 'museum.name'), address: from },
          replyTo: EMAIL,
          // As an object: a text would be read as a list of addresses.
          to: { name: '', address: to },
          subject,
          text,
          attachments: [
            {
              filename: attachment.fileName,
              content: Buffer.from(attachment.content),
              contentType: 'application/pdf',
            },
          ],
        });
      } catch (error) {
        // The messages of the library can quote the address: only the codes go on.
        const { code, responseCode } = error as { code?: string; responseCode?: number };
        throw new MailNotSent([code ?? 'no code', responseCode].filter(Boolean).join(' '));
      }
    },
  };
}
