// The edge: hands the desk's emails to the mail provider.

import { appendFileSync } from 'node:fs';

import { NotSent } from './desk.js';
import { Refused } from './vendor/mailer.js';

/** @import { Send } from './desk.js' */
/** @import { Mailer } from './vendor/mailer.js' */

const DESK_EMAIL = 'desk@example.com';

/**
 * Make the send that hands every email to this mailer.
 * @param {Mailer} mailer
 * @returns {Send}
 */
export function through(mailer) {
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
      throw new NotSent(`emails to ${message.to} are stopped`);
    }
    send(message);
  };
}

/**
 * Wrap a send, so that every email also gets a line in this file. A
 * refused email gets a line too. The caller still hears the refusal.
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
