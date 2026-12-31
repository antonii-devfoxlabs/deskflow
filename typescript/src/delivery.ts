// The edge: hands the desk's emails to the mail provider.

import { appendFileSync } from 'node:fs';

import type { Send } from './desk.ts';
import type { Mailer } from './vendor/mailer.ts';

const DESK_EMAIL = 'desk@example.com';

// Make the send that hands every email to this mailer.
export function through(mailer: Mailer): Send {
  return (message) => {
    mailer.send({
      from: DESK_EMAIL,
      to: [message.to],
      subject: message.subject,
      text: message.body,
    });
  };
}

// Wrap a send, so that every email also gets a line in this file.
export function logged(send: Send, path: string): Send {
  return (message) => {
    send(message);
    appendFileSync(path, `${message.to}: ${message.subject}\n`);
  };
}
