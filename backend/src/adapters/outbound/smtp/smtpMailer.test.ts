import type { createTransport } from 'nodemailer';
import { MailNotSent } from '../../../ports/mailer';
import { createSmtpMailer } from './smtpMailer';

const env = { SMTP_HOST: 'smtp.example.com', SMTP_PORT: '587', MAIL_FROM: 'bookings@example.com' };

const email = {
  to: 'anna@example.com',
  subject: 'Subject',
  text: 'Text',
  attachment: { fileName: 'museo-codex-2027-01-13.pdf', content: new Uint8Array([37, 80, 68, 70]) },
};

// A fake client: no unit test talks to a real mail service.
function setup(variables: Record<string, string> = {}) {
  const sendMail = jest.fn().mockResolvedValue({});
  const transport = jest.fn().mockReturnValue({ sendMail });
  const mailer = createSmtpMailer({ ...env, ...variables }, transport as unknown as typeof createTransport);
  return { mailer, transport, sendMail };
}

let log: jest.SpyInstance;

beforeEach(() => {
  log = jest.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  log.mockRestore();
});

describe('SMTP mailer', () => {
  it('is off without SMTP_HOST, and says so once', () => {
    const { mailer, transport } = setup({ SMTP_HOST: '' });

    expect(mailer).toBeUndefined();
    expect(transport).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledTimes(1);
  });

  it.each<[string, Record<string, string>]>([
    ['no sender', { MAIL_FROM: '' }],
    ['a sender that is not one address', { MAIL_FROM: 'a@example.com, b@example.com' }],
    ['no port', { SMTP_PORT: '' }],
    ['a port that is not a number', { SMTP_PORT: 'smtp' }],
    ['a port too big', { SMTP_PORT: '65536' }],
    ['a user without a password', { SMTP_USER: 'user' }],
    ['a password without a user', { SMTP_PASSWORD: 'fake-password' }],
  ])('refuses to start with %s', (_case, variables) => {
    expect(() => setup(variables)).toThrow(/SMTP_PORT|MAIL_FROM|SMTP_USER and SMTP_PASSWORD/);
  });

  const timeouts = { connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000, dnsTimeout: 10_000 };
  const login = { SMTP_USER: 'user', SMTP_PASSWORD: 'fake-password' };
  const auth = { user: 'user', pass: 'fake-password' };

  it.each<[string, Record<string, string>, object]>([
    ['requires STARTTLS with a user', login, { port: 587, secure: false, requireTLS: true, auth }],
    ['is encrypted from the start on port 465', { ...login, SMTP_PORT: '465' }, { port: 465, secure: true, auth }],
    ['asks for no encryption without a user', { SMTP_PORT: '1025' }, { port: 1025, secure: false, requireTLS: false }],
  ])('%s', (_case, variables, options) => {
    const { transport } = setup(variables);

    expect(transport).toHaveBeenCalledWith(expect.objectContaining({ host: env.SMTP_HOST, ...timeouts, ...options }));
  });

  it('sends to one address given as an object, with the PDF attached', async () => {
    const { mailer, sendMail } = setup();

    await mailer!.send(email);

    expect(sendMail).toHaveBeenCalledWith({
      from: { name: 'Museo del Codex', address: 'bookings@example.com' },
      replyTo: 'info@museocodexrossano.it',
      to: { name: '', address: 'anna@example.com' },
      subject: 'Subject',
      text: 'Text',
      attachments: [
        { filename: 'museo-codex-2027-01-13.pdf', content: Buffer.from('%PDF'), contentType: 'application/pdf' },
      ],
    });
  });

  it.each<[object, string]>([
    [{ code: 'EENVELOPE', responseCode: 550 }, 'EENVELOPE 550'],
    [{ code: 'ETIMEDOUT' }, 'ETIMEDOUT'],
    [{}, 'no code'],
  ])('fails with the codes only, without the messages of the library (%j)', async (codes, reason) => {
    const { mailer, sendMail } = setup();
    sendMail.mockRejectedValue(Object.assign(new Error('Recipient <anna@example.com> rejected'), codes));

    const failure = await mailer!.send(email).catch((error: Error) => error);

    expect(failure).toStrictEqual(new MailNotSent(reason));
  });
});
