// The edge: hands the desk's emails to the mail provider.

import { appendFileSync } from 'node:fs';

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
    mailer.send({
      from: DESK_EMAIL,
      to: [message.to],
      subject: message.subject,
      text: message.body,
    });
  };
}

/**
 * Wrap a send, so that every email also gets a line in this file.
 * @param {Send} send
 * @param {string} path
 * @returns {Send}
 */
export function logged(send, path) {
  return (message) => {
    send(message);
    appendFileSync(path, `${message.to}: ${message.subject}\n`);
  };
}
