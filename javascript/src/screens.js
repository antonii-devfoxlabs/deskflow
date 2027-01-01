// What the support team reads: pages, the report and three lists.

import * as categories from './categories.js';
import * as rules from './rules.js';

// What an agent sees when they open a ticket, and what to do.
export function page(ticket, steps = []) {
  const assignee = ticket.assignee;
  const answerIn = (ticket.due - ticket.opened) / 3_600;
  return [
    `Ticket ${ticket.id}: ${ticket.subject}`,
    `  team      ${ticket.team}`,
    `  agent     ${assignee === null ? 'nobody yet' : assignee}`,
    `  answer    within ${answerIn} h`,
    `  status    ${rules.status(ticket)}`,
    ...[...steps].map((step, index) => `  step ${index + 1}    ${step}`),
  ].join('\n');
}

// Who sent the ticket, only for the agent who has it.
export function contact(ticket, agent) {
  if (ticket.assignee !== agent) {
    return '  customer  you may not see this customer';
  }
  const { customer } = ticket;
  return `  customer  ${customer.name}, ${customer.email}`;
}

// The first words of an answer, for an agent who writes one.
export function greeting(ticket) {
  return `  greeting  Hello ${ticket.customer.name},`;
}

// The support manager's list: open tickets by team, late and due soon.
export function report(tickets, now) {
  return summary(tickets.active(), now);
}

// The report's words, for these tickets at this moment.
export function summary(tickets, now) {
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
export function poster() {
  const lines = ['Answer these first'];
  for (const row of rules.FIXED) {
    lines.push(`  ${row.text}: ${row.most} h`);
  }
  return lines.join('\n');
}

// For an agent: every category a ticket can have, under its team.
export function choices() {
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
export function overview(tickets) {
  const numbers = new Map();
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
