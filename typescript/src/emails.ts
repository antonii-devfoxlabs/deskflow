// The emails the desk sends, word for word.

import type { Ticket } from './ticket.ts';
import { Mailer } from './vendor/mailer.ts';

const DESK_EMAIL = 'desk@example.com';
const LAST_LINE = 'Deskflow Ltd, 5 Mill Road, Leeds';

function send(to: string, subject: string, body: string): void {
  const mailer = new Mailer('deskflow');
  mailer.send({
    from: DESK_EMAIL,
    to,
    subject,
    body: `${body}\n\n${LAST_LINE}`,
  });
}

export function opened(ticket: Ticket): void {
  const { id, subject, team, customer } = ticket;
  send(
    customer.email,
    `Ticket ${id}: ${subject}`,
    `Hello ${customer.name}, the ${team} team has your ticket.`,
  );
}

export function assigned(ticket: Ticket, to: string): void {
  send(to, `Ticket ${ticket.id} is yours`, ticket.subject);
}

export function answered(ticket: Ticket, text: string): void {
  send(
    ticket.customer.email,
    `Ticket ${ticket.id}: ${ticket.subject}`,
    `${text}\n\n${ticket.assignee}`,
  );
}

export function closed(ticket: Ticket, to: string): void {
  send(to, `Ticket ${ticket.id} is closed`, ticket.subject);
}
