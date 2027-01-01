// What the support team reads: a page, the report and two lists.

import * as categories from './categories.ts';
import * as desk from './desk.ts';
import * as rules from './rules.ts';

// All that the report's words need from a ticket.
type Listed = rules.Due & { team: string };

// What an agent sees when they open a ticket, and what to do.
export function page(
  tickets: desk.TicketRepository,
  number: number,
  steps: Iterable<string> = [],
): string {
  const ticket = desk.find(tickets, number);
  const assignee = ticket.assignee;
  const answerIn = (ticket.due - ticket.opened) / 3_600;
  return [
    `Ticket ${number}: ${ticket.subject}`,
    `  customer  ${ticket.customer.name}`,
    `  team      ${ticket.team}`,
    `  agent     ${assignee === null ? 'nobody yet' : assignee}`,
    `  answer    within ${answerIn} h`,
    `  status    ${rules.status(ticket)}`,
    ...[...steps].map((step, index) => `  step ${index + 1}    ${step}`),
  ].join('\n');
}

// The support manager's list: open tickets by team, late and due soon.
export function report(tickets: desk.TicketRepository, now: number): string {
  return summary(tickets.active(), now);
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

// For an agent: every category a ticket can have, under its team.
export function choices(): string {
  const lines = ['Categories'];
  for (const [team, inside] of Object.entries(categories.TEAMS)) {
    const number = inside.reduce(
      (sum, category) => sum + categories.count(category),
      0,
    );
    lines.push(`  ${team}: ${number}`);
    for (const category of inside) {
      lines.push(...names(category, '    '));
    }
  }
  return lines.join('\n');
}

// A line for the category, then the lines of everything inside it.
function names(category: categories.Category, space: string): string[] {
  if (typeof category === 'string') {
    return [space + category];
  }
  if (category.retired) {
    return [];
  }
  const lines = [space + category.name];
  for (const part of category.inside) {
    lines.push(...names(part, space + '  '));
  }
  return lines;
}
