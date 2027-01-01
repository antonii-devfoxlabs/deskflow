// The emails the desk sends, word for word.

const LAST_LINE = 'Deskflow Ltd, 5 Mill Road, Leeds';

/**
 * One email, in the desk's own words.
 * @typedef {object} Message
 * @property {string} to
 * @property {string} subject
 * @property {string} body
 */

/** @returns {Message} */
function message(to, subject, body) {
  return { to, subject, body: `${body}\n\n${LAST_LINE}` };
}

export function opened(ticket) {
  const { id, subject, team, customer } = ticket;
  return message(
    customer.email,
    `Ticket ${id}: ${subject}`,
    `Hello ${customer.name}, the ${team} team has your ticket.`,
  );
}

// If it is urgent, the agent also reads who the customer is.
export function assigned(ticket, to) {
  let body = ticket.subject;
  const { customer } = ticket;
  // In a brief ticket, the customer is only a number.
  if (ticket.priority === 'urgent' && typeof customer !== 'number') {
    body += `\nCustomer: ${customer.name}, ${customer.email}`;
  }
  return message(to, `Ticket ${ticket.id} is yours`, body);
}

export function answered(ticket, text) {
  return message(
    ticket.customer.email,
    `Ticket ${ticket.id}: ${ticket.subject}`,
    `${text}\n\n${ticket.assignee}`,
  );
}

export function closed(ticket, to) {
  return message(to, `Ticket ${ticket.id} is closed`, ticket.subject);
}

// An agent's open tickets, each one with its status.
export function reminded(tickets, to) {
  const lines = tickets.map(
    ([ticket, status]) => `Ticket ${ticket.id}: ${ticket.subject}, ${status}`,
  );
  return message(to, 'Your open tickets', lines.join('\n'));
}
