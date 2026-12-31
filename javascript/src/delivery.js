// The edge: hands the desk's emails to the mail provider.

/** @import { Message } from './emails.js' */

import { Mailer } from './vendor/mailer.js';

const DESK_EMAIL = 'desk@example.com';

/**
 * Hand one email to the mail provider.
 * @param {Message} message
 */
export function deliver(message) {
  const mailer = new Mailer('deskflow');
  mailer.send({
    from: DESK_EMAIL,
    to: [message.to],
    subject: message.subject,
    text: message.body,
  });
}
