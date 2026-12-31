// The edge: hands the desk's emails to the mail provider.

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
