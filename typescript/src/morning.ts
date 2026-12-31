// Every morning: one email to each agent, with their open tickets.

import type { Message } from './emails.ts';
import * as storage from './storage.ts';
import type { TicketRow } from './ticket.ts';

const ADDRESSES = new Map([
  ['Grace', 'grace@example.com'],
  ['Omar', 'omar@example.com'],
]);
const LAST_LINE = 'Deskflow Ltd, 5 Mill Road, Leeds';

// Send each agent the list of their open tickets.
export function remind(send: (message: Message) => void): void {
  using database = storage.connect();
  for (const [agent, address] of ADDRESSES) {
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
