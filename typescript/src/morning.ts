// Every morning: one email to each agent, with their open tickets.

import type { DatabaseSync } from 'node:sqlite';

import * as desk from './desk.ts';
import * as emails from './emails.ts';
import * as rules from './rules.ts';
import * as storage from './storage.ts';
import type { TicketRow } from './ticket.ts';

// Send each agent their open tickets; return the refused addresses.
export function remind(database: DatabaseSync, send: desk.Send): string[] {
  const refused: string[] = [];
  const tickets = storage.active(database);
  for (const [agent, address] of desk.AGENTS) {
    const mine = tickets.filter((ticket) => ticket.assignee === agent);
    if (mine.length > 0) {
      const listed: [TicketRow, string][] = mine.map((ticket) => [
        ticket,
        rules.status(ticket),
      ]);
      try {
        send(emails.reminded(listed, address));
      } catch (error) {
        if (!(error instanceof desk.NotSent)) throw error;
        refused.push(address);
      }
    }
  }
  return refused;
}
