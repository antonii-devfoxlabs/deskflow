// What the support team reads: a page, the report and the poster.

import * as desk from './desk.ts';
import * as rules from './rules.ts';
import * as storage from './storage.ts';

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

// The support manager's list: open and late tickets, by team.
export function report(): string {
  const now = Math.floor(Date.now() / 1_000);
  using database = storage.connect();
  const teams = database
    .prepare(
      `SELECT team, COUNT(*) AS open,
        SUM(waiting = 0 AND due < ?) AS late
        FROM tickets WHERE closed = 0 GROUP BY team ORDER BY team`,
    )
    .all(now) as { team: string; open: number; late: number }[];
  const lines = ['Open tickets'];
  for (const row of teams) {
    lines.push(`  ${row.team}: ${row.open}, late ${row.late}`);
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
