// Every morning: one email to each agent, with their open tickets.

import * as desk from './desk.js';
import * as emails from './emails.js';
import * as rules from './rules.js';

/** @import { Send } from './desk.js' */

/**
 * Send each agent the list of their open tickets.
 * @param {Send} send
 */
export function remind(database, send) {
  for (const [agent, address] of desk.AGENTS) {
    const numbers = openTickets(database, agent);
    const tickets = numbers.map((number) => desk.find(database, number));
    if (tickets.length > 0) {
      const listed = tickets.map((ticket) => [ticket, rules.status(ticket)]);
      send(emails.reminded(listed, address));
    }
  }
}

// The numbers of an agent's open tickets, the most urgent first.
function openTickets(database, agent) {
  return database
    .prepare(
      `SELECT id FROM tickets WHERE assignee = ? AND closed = 0
        ORDER BY due`,
    )
    .all(agent)
    .map((ticket) => ticket.id);
}
