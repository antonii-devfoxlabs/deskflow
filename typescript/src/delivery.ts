// The edge: hands the desk's emails to the mail provider.

import type { Message } from './emails.ts';
import { Mailer } from './vendor/mailer.ts';

const DESK_EMAIL = 'desk@example.com';

// Hand one email to the mail provider.
export function deliver(message: Message): void {
  const mailer = new Mailer('deskflow');
  mailer.send({
    from: DESK_EMAIL,
    to: [message.to],
    subject: message.subject,
    text: message.body,
  });
}
