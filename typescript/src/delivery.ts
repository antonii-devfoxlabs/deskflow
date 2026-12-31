// The edge: hands the desk's emails to the mail provider.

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
