// What the support team reads: a page, the report and the poster.

import * as desk from './desk.ts';
import * as rules from './rules.ts';
import * as storage from './storage.ts';
import type { TicketRow } from './ticket.ts';

// All that the report's words need from a ticket.
type Listed = rules.Due & { team: string };

// What an agent sees when they open a ticket.
export function page(number: number): string {
  const ticket = desk.find(number);
  const assignee = ticket.assignee;
  const answerIn = (ticket.due - ticket.opened) / 3_600;
  return [
    `Ticket ${number}: ${ticket.subject}`,
    `  customer  ${ticket.customer.name}`,
    `  team      ${ticket.team}`,
    `  agent     ${assignee === null ? 'nobody yet' : assignee}`,
    `  answer    within ${answerIn} h`,
    `  status    ${rules.status(ticket)}`,
  ].join('\n');
}

// The support manager's list: open tickets by team, late and due soon.
export function report(): string {
  using database = storage.connect();
  const tickets = database
    .prepare('SELECT * FROM tickets WHERE closed = 0')
    .all() as TicketRow[];
  return summary(tickets, Math.floor(Date.now() / 1_000));
}

// The report's words, for these tickets at this moment.
export function summary(tickets: Listed[], now: number): string {
  const lines = ['Open tickets'];
  const teams = new Set(tickets.map((ticket) => ticket.team));
  for (const team of [...teams].sort()) {
    const mine = tickets.filter((ticket) => ticket.team === team);
    const late = mine.filter((ticket) => rules.late(ticket, now)).length;
    const soon = mine.filter((ticket) => rules.soon(ticket, now)).length;
    lines.push(`  ${team}: ${mine.length}, late ${late}, soon ${soon}`);
  }
  return lines.join('\n');
}

// For the wall: the tickets that wait a fixed time at most.
export function poster(): string {
  const lines = ['Answer these first'];
  for (const row of rules.FIXED) {
    lines.push(`  ${row.text}: ${row.most} h`);
  }
  return lines.join('\n');
}
