// The edge: hands the desk's messages to the providers.

import { appendFileSync } from 'node:fs';

import { NotSent, type Send } from './desk.ts';
import { type Chat, posts, Unknown } from './vendor/chat.ts';
import { type Mailer, outbox, Refused } from './vendor/mailer.ts';
import { Rejected, type Sms, texts } from './vendor/sms.ts';

const DESK_EMAIL = 'desk@example.com';

// Make the send that hands every message to its provider.
export function through(mailer: Mailer, chat: Chat, sms: Sms): Send {
  return (message) => {
    try {
      if (message.channel === 'chat') {
        chat.post(message.to, message.body);
      } else if (message.channel === 'sms') {
        sms.text(message.to, message.body);
      } else {
        mailer.send({
          from: DESK_EMAIL,
          to: [message.to],
          subject: message.subject,
          text: message.body,
        });
      }
    } catch (error) {
      if (
        error instanceof Refused ||
        error instanceof Unknown ||
        error instanceof Rejected
      ) {
        throw new NotSent(error.message, { cause: error });
      }
      throw error;
    }
  };
}

// How many messages the providers got since the program started.
export function sent(): string {
  const counts = `email ${outbox.length}, chat ${posts.length}`;
  return `Sent: ${counts}, SMS ${texts.length}`;
}

// Take a message as a send does, and send it to nobody.
export function pretend(): void {}

// Stand in front of a send, and refuse every stopped address.
export function guarded(send: Send, stopped: string[]): Send {
  return (message) => {
    if (stopped.includes(message.to)) {
      throw new NotSent(`messages to ${message.to} are stopped`);
    }
    send(message);
  };
}

// Wrap a send, so that every message also gets a line in this file. A
// refused message gets a line too. The caller still hears the refusal.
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
