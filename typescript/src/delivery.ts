// The edge: hands the desk's emails to the mail provider.

import { appendFileSync } from 'node:fs';

import { NotSent, type Send } from './desk.ts';
import { type Mailer, Refused } from './vendor/mailer.ts';

const DESK_EMAIL = 'desk@example.com';

// Make the send that hands every email to this mailer.
export function through(mailer: Mailer): Send {
  return (message) => {
    try {
      mailer.send({
        from: DESK_EMAIL,
        to: [message.to],
        subject: message.subject,
        text: message.body,
      });
    } catch (error) {
      if (error instanceof Refused) {
        throw new NotSent(error.message, { cause: error });
      }
      throw error;
    }
  };
}

// Take an email as a send does, and send it to nobody.
export function pretend(): void {}

// Stand in front of a send, and refuse every stopped address.
export function guarded(send: Send, stopped: string[]): Send {
  return (message) => {
    if (stopped.includes(message.to)) {
      throw new NotSent(`emails to ${message.to} are stopped`);
    }
    send(message);
  };
}

// Wrap a send, so that every email also gets a line in this file. A
// refused email gets a line too. The caller still hears the refusal.
export function logged(send: Send, path: string): Send {
  const write = (line: string) => appendFileSync(path, `${line}\n`);
  return (message) => {
    const line = `${message.to}: ${message.subject}`;
    try {
      send(message);
    } catch (error) {
      if (error instanceof NotSent) {
        write(`${line} (not sent)`);
      }
      throw error;
    }
    write(line);
  };
}
