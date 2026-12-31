// The emails the desk sends, word for word.

import { Mailer } from './vendor/mailer.js';

const DESK_EMAIL = 'desk@example.com';
const LAST_LINE = 'Deskflow Ltd, 5 Mill Road, Leeds';

function send(to, subject, body) {
  const mailer = new Mailer('deskflow');
  mailer.send({
    from: DESK_EMAIL,
    to,
    subject,
    body: `${body}\n\n${LAST_LINE}`,
  });
}

export function opened(ticket) {
  const { id, subject, team, customer } = ticket;
  send(
    customer.email,
    `Ticket ${id}: ${subject}`,
    `Hello ${customer.name}, the ${team} team has your ticket.`,
  );
}

export function assigned(ticket, to) {
  send(to, `Ticket ${ticket.id} is yours`, ticket.subject);
}

export function answered(ticket, text) {
  send(
    ticket.customer.email,
    `Ticket ${ticket.id}: ${ticket.subject}`,
    `${text}\n\n${ticket.assignee}`,
  );
}

export function closed(ticket, to) {
  send(to, `Ticket ${ticket.id} is closed`, ticket.subject);
}
