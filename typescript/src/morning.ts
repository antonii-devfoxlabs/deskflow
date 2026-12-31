// Every morning: one email to each agent, with their open tickets.

import * as desk from './desk.ts';
import * as storage from './storage.ts';
import type { TicketRow } from './ticket.ts';

const LAST_LINE = 'Deskflow Ltd, 5 Mill Road, Leeds';

// Send each agent the list of their open tickets.
export function remind(send: desk.Send): void {
  using database = storage.connect();
  for (const [agent, address] of desk.AGENTS) {
    const tickets = database
      .prepare(
        `SELECT * FROM tickets WHERE assignee = ? AND closed = 0
          ORDER BY due`,
      )
      .all(agent) as TicketRow[];
    if (tickets.length > 0) {
      const body = `${tickets.map(line).join('\n')}\n\n${LAST_LINE}`;
      send({ to: address, subject: 'Your open tickets', body });
    }
  }
}

function line(ticket: TicketRow): string {
  let status = 'in progress';
  if (ticket.waiting) {
    status = 'waiting for the customer';
  }
  return `Ticket ${ticket.id}: ${ticket.subject}, ${status}`;
}
