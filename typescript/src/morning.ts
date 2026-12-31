// Every morning: one email to each agent, with their open tickets.

import type { DatabaseSync } from 'node:sqlite';

import * as desk from './desk.ts';
import * as emails from './emails.ts';
import * as rules from './rules.ts';
import type { Ticket } from './ticket.ts';

// Send each agent the list of their open tickets.
export function remind(database: DatabaseSync, send: desk.Send): void {
  for (const [agent, address] of desk.AGENTS) {
    const numbers = openTickets(database, agent);
    const tickets = numbers.map((number) => desk.find(database, number));
    if (tickets.length > 0) {
      const listed: [Ticket, string][] = tickets.map((ticket) => [
        ticket,
        rules.status(ticket),
      ]);
      send(emails.reminded(listed, address));
    }
  }
}

// The numbers of an agent's open tickets, the most urgent first.
function openTickets(database: DatabaseSync, agent: string): number[] {
  const tickets = database
    .prepare(
      `SELECT id FROM tickets WHERE assignee = ? AND closed = 0
        ORDER BY due`,
    )
    .all(agent) as { id: number }[];
  return tickets.map((ticket) => ticket.id);
}
