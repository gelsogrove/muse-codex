export interface Email {
  /** One address, never a list. */
  to: string;
  subject: string;
  text: string;
  attachment: { fileName: string; content: Uint8Array };
}

export interface Mailer {
  /** Fails with MailNotSent. */
  send(email: Email): Promise<void>;
}

/** The reason is made of codes only, so that it can be logged: no address and no booking code. */
export class MailNotSent extends Error {}
