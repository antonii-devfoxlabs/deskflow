// The messages the desk sends, word for word.

import type { Ticket, TicketRow } from './ticket.ts';

// One message, in the desk's own words, for any channel.
export type Message = {
  readonly to: string;
  readonly subject: string;
  readonly body: string;
  readonly urgent?: boolean;
};

function message(to: string, subject: string, body: string): Message {
  return { to, subject, body };
}

export function opened(ticket: Ticket): Message {
  const { id, subject, team, customer } = ticket;
  return message(
    customer.email.text,
    `Ticket ${id}: ${subject}`,
    `Hello ${customer.name}, the ${team} team has your ticket.`,
  );
}

// If it is urgent, the agent also reads who the customer is.
export function assigned(ticket: Ticket, to: string): Message {
  let body = ticket.subject;
  const urgent = ticket.priority === 'urgent';
  if (urgent) {
    const { customer } = ticket;
    const email = customer.email.hidden();
    body += `\nCustomer: ${customer.name}, ${email}`;
  }
  const yours = message(to, `Ticket ${ticket.id} is yours`, body);
  return { ...yours, urgent };
}

// The customer reads who works on the ticket.
export function taken(ticket: Ticket, agent: string): Message {
  const { id, subject, customer } = ticket;
  return message(
    customer.email.text,
    `Ticket ${id}: ${subject}`,
    `Hello ${customer.name}, ${agent} works on it now.`,
  );
}

export function answered(ticket: Ticket, text: string): Message {
  return message(
    ticket.customer.email.text,
    `Ticket ${ticket.id}: ${ticket.subject}`,
    `${text}\n\n${ticket.assignee}`,
  );
}

// An agent reads what the customer wrote back.
export function wrote(ticket: Ticket, text: string, to: string): Message {
  const { id, customer } = ticket;
  return message(to, `Ticket ${id}: ${customer.name} writes`, text);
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

// The customer reads how much money comes back.
export function refunded(ticket: Ticket, euros: number): Message {
  const { id, subject, customer } = ticket;
  return message(
    customer.email.text,
    `Ticket ${id}: ${subject}`,
    `Hello ${customer.name}, you get ${euros} euros back.`,
  );
}

// Somebody is asked for a yes to this much money.
export function asked(
  ticket: Ticket,
  euros: number,
  asks: string,
  to: string,
): Message {
  const { id, subject } = ticket;
  return message(
    to,
    `Ticket ${id}: ${euros} euros back?`,
    `${subject}\n${asks} asks for your yes.`,
  );
}

// Somebody who can decide more reads that a ticket is late.
export function overdue(ticket: TicketRow, to: string): Message {
  const { id, subject } = ticket;
  const agent = ticket.assignee ?? 'nobody yet';
  return message(to, `Ticket ${id} is late`, `${subject}\nAgent: ${agent}`);
}
