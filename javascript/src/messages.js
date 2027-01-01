// The messages the desk sends, word for word.

/**
 * One message, in the desk's own words, for any channel.
 * @typedef {object} Message
 * @property {string} to
 * @property {string} subject
 * @property {string} body
 * @property {boolean} [urgent]
 * @property {string} [sound] what a phone plays: 'none', or 'critical' if
 *   it is urgent
 */

/** @returns {Message} */
function message(to, subject, body) {
  return { to, subject, body };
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
