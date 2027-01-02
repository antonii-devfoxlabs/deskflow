// What the support team reads: pages, the report and three lists.

import * as categories from './categories.ts';
import * as desk from './desk.ts';
import * as rules from './rules.ts';
import { allowed, MOVES } from './state.ts';
import type { Ticket } from './ticket.ts';

// All that the report's words need from a ticket.
type Listed = rules.Due & { team: string };

// What an agent sees when they open a ticket, and what to do.
export function page(ticket: Ticket, steps: Iterable<string> = []): string {
  const assignee = ticket.assignee;
  return [
    `Ticket ${ticket.id}: ${ticket.subject}`,
    `  team      ${ticket.team}`,
    `  agent     ${assignee === null ? 'nobody yet' : assignee}`,
    `  answer    within ${ticket.deadline.hours()} h`,
    `  status    ${rules.status(ticket)}`,
    ...(ticket.state === 'on hold' ? [`  waits for ${ticket.company}`] : []),
    ...(ticket.reopened ? ['  reopened  yes'] : []),
    `  you can   ${allowed(ticket).join(', ')}`,
    ...[...steps].map((step, index) => `  step ${index + 1}    ${step}`),
  ].join('\n');
}

// Every move from one state to another, as a picture for Mermaid.
export function moves(): string {
  const id = (state: string) => state.replaceAll(' ', '_');
  const rows = Object.entries(MOVES);
  return [
    'stateDiagram-v2',
    ...rows.map(([state]) => `  state "${state}" as ${id(state)}`),
    '  [*] --> open',
    ...rows.flatMap(([state, row]) =>
      Object.entries(row)
        .filter(([, after]) => after !== state)
        .map(([step, after]) => `  ${id(state)} --> ${id(after)}: ${step}`),
    ),
  ].join('\n');
}

// Who sent the ticket, for an agent who asks.
export function contact(ticket: Ticket): string {
  const { customer } = ticket;
  return `  customer  ${customer.name}, ${customer.email.text}`;
}

// The first words of an answer, for an agent who writes one.
export function greeting(ticket: Ticket): string {
  return `  greeting  Hello ${ticket.customer.name},`;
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
    const number = inside.reduce((sum, part) => sum + [...part].length, 0);
    lines.push(`  ${team}: ${number}`);
    for (const category of inside) {
      lines.push(...category.lines().map((line) => `    ${line}`));
    }
  }
  return lines.join('\n');
}

// For the manager: how many of these tickets each category has.
export function overview(tickets: readonly { category: string }[]): string {
  const numbers = new Map<string, number>();
  for (const { category } of tickets) {
    numbers.set(category, (numbers.get(category) ?? 0) + 1);
  }
  const lines = ['Open tickets by category'];
  for (const [team, inside] of Object.entries(categories.TEAMS)) {
    lines.push(`  ${team}`);
    const names = inside.flatMap((category) => [...category]);
    const width = Math.max(...names.map((name) => name.length));
    for (const name of names) {
      lines.push(`    ${name.padEnd(width)}  ${numbers.get(name) ?? 0}`);
    }
  }
  const quiet = [...categories.CRASH].filter((name) => !numbers.has(name));
  const crashes = quiet.join(', ') || 'none';
  lines.push(`  Crashes without a ticket: ${crashes}`);
  return lines.join('\n');
}
