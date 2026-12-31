// Every morning: one email to each agent, with their open tickets.

import * as desk from './desk.js';
import * as storage from './storage.js';

/** @import { Send } from './desk.js' */

const LAST_LINE = 'Deskflow Ltd, 5 Mill Road, Leeds';

/**
 * Send each agent the list of their open tickets.
 * @param {Send} send
 */
export function remind(send) {
  using database = storage.connect();
  for (const [agent, address] of desk.AGENTS) {
    const tickets = database
      .prepare(
        `SELECT * FROM tickets WHERE assignee = ? AND closed = 0
          ORDER BY due`,
      )
      .all(agent);
    if (tickets.length > 0) {
      const body = `${tickets.map(line).join('\n')}\n\n${LAST_LINE}`;
      send({ to: address, subject: 'Your open tickets', body });
    }
  }
}

function line(ticket) {
  let status = 'in progress';
  if (ticket.waiting) {
    status = 'waiting for the customer';
  }
  return `Ticket ${ticket.id}: ${ticket.subject}, ${status}`;
}
