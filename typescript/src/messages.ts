// The messages the desk sends, word for word.

import type { Ticket, TicketRow } from './ticket.ts';

// One message, in the desk's own words, for any channel.
export type Message = {
  readonly to: string;
  readonly subject: string;
  readonly body: string;
  readonly urgent?: boolean;
  // What a phone plays: 'none', or 'critical' if it is urgent.
  readonly sound?: string;
};

function message(to: string, subject: string, body: string): Message {
  return { to, subject, body };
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
export function assigned(ticket: Ticket, to: string): Message {
  let body = ticket.subject;
  let sound = 'none';
  const urgent = ticket.priority === 'urgent';
  if (urgent) {
    const { customer } = ticket;
    body += `\nCustomer: ${customer.name}, ${customer.email}`;
    sound = 'critical';
  }
  const yours = message(to, `Ticket ${ticket.id} is yours`, body);
  return { ...yours, urgent, sound };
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
