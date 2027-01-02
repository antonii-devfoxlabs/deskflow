// The edge: the way of a message, from the desk to its channel.

import { appendFileSync } from 'node:fs';

import { Email } from './address.ts';
import * as contacts from './contacts.ts';
import { NotSent, type Send } from './desk.ts';
import { posts } from './vendor/chat.ts';
import { outbox } from './vendor/mailer.ts';
import { alerts } from './vendor/push.ts';
import { texts } from './vendor/sms.ts';

type Channels = Record<contacts.Contact['channel'], Send>;

// Make the send that takes the channel each person wants.
export function reach(channels: Channels): Send {
  return (message) => {
    const { channel, to } = contacts.find(message.to);
    const send = channels[channel];
    send({ ...message, to });
  };
}

// How many messages the providers got since the program started.
export function sent(): string {
  const counts = `email ${outbox.length}, chat ${posts.length}`;
  return `Sent: ${counts}, SMS ${texts.length}, push ${alerts.length}`;
}

// Take a message as a send does, and send it to nobody.
export function pretend(): void {}

// Stand in front of a send, and refuse every stopped address.
export function guarded(send: Send, stopped: Email[]): Send {
  return (message) => {
    const to = new Email(message.to);
    if (stopped.some((email) => email.equals(to))) {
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
