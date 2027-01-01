// The emails the desk sends, word for word.

import type { Ticket, TicketRow } from './ticket.ts';

const LAST_LINE = 'Deskflow Ltd, 5 Mill Road, Leeds';

// One email, in the desk's own words.
export type Message = {
  readonly to: string;
  readonly subject: string;
  readonly body: string;
};

function message(to: string, subject: string, body: string): Message {
  return { to, subject, body: `${body}\n\n${LAST_LINE}` };
}

export function opened(ticket: Ticket): Message {
  const { id, subject, team, customer } = ticket;
  return message(
    customer.email,
    `Ticket ${id}: ${subject}`,
    `Hello ${customer.name}, the ${team} team has your ticket.`,
  );
}

// If it is urgent, the agent also reads who the customer is.
export function assigned(ticket: Ticket | TicketRow, to: string): Message {
  let body = ticket.subject;
  const { customer } = ticket;
  // In a brief ticket, the customer is only a number.
  if (ticket.priority === 'urgent' && typeof customer !== 'number') {
    body += `\nCustomer: ${customer.name}, ${customer.email}`;
  }
  return message(to, `Ticket ${ticket.id} is yours`, body);
}

export function answered(ticket: Ticket, text: string): Message {
  return message(
    ticket.customer.email,
    `Ticket ${ticket.id}: ${ticket.subject}`,
    `${text}\n\n${ticket.assignee}`,
  );
}

export function closed(ticket: Ticket, to: string): Message {
  return message(to, `Ticket ${ticket.id} is closed`, ticket.subject);
}

// An agent's open tickets, each one with its status.
export function reminded(
  tickets: [TicketRow, string][],
  to: string,
): Message {
  const lines = tickets.map(
    ([ticket, status]) => `Ticket ${ticket.id}: ${ticket.subject}, ${status}`,
  );
  return message(to, 'Your open tickets', lines.join('\n'));
}
