// The edge: hands the desk's messages to the providers.

import { appendFileSync } from 'node:fs';

import { NotSent } from './desk.js';
import { posts, Unknown } from './vendor/chat.js';
import { outbox, Refused } from './vendor/mailer.js';
import { Rejected, texts } from './vendor/sms.js';

/** @import { Send } from './desk.js' */
/** @import { Chat } from './vendor/chat.js' */
/** @import { Mailer } from './vendor/mailer.js' */
/** @import { Sms } from './vendor/sms.js' */

const DESK_EMAIL = 'desk@example.com';

/**
 * Make the send that hands every message to its provider.
 * @param {Mailer} mailer
 * @param {Chat} chat
 * @param {Sms} sms
 * @returns {Send}
 */
export function through(mailer, chat, sms) {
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
export function sent() {
  const counts = `email ${outbox.length}, chat ${posts.length}`;
  return `Sent: ${counts}, SMS ${texts.length}`;
}

// Take a message as a send does, and send it to nobody.
export function pretend() {}

/**
 * Stand in front of a send, and refuse every stopped address.
 * @param {Send} send
 * @param {string[]} stopped
 * @returns {Send}
 */
export function guarded(send, stopped) {
  return (message) => {
    if (stopped.includes(message.to)) {
      throw new NotSent(`messages to ${message.to} are stopped`);
    }
    send(message);
  };
}

/**
 * Wrap a send, so that every message also gets a line in this file. A
 * refused message gets a line too. The caller still hears the refusal.
 * @param {Send} send
 * @param {string} path
 * @returns {Send}
 */
export function logged(send, path) {
  const write = (line) => appendFileSync(path, `${line}\n`);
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
