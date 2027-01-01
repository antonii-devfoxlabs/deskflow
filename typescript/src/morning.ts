// Every morning: one message to each agent, with their open tickets.

import * as desk from './desk.ts';
import * as messages from './messages.ts';
import * as rules from './rules.ts';
import type { TicketRow } from './ticket.ts';

// Send each agent their open tickets; return the refused addresses.
export function remind(
  tickets: desk.TicketRepository,
  send: desk.Send,
): string[] {
  const refused: string[] = [];
  const active = tickets.active();
  for (const [agent, address] of desk.AGENTS) {
    const mine = active.filter((ticket) => ticket.assignee === agent);
    if (mine.length > 0) {
      const listed: [TicketRow, string][] = mine.map((ticket) => [
        ticket,
        rules.status(ticket),
      ]);
      try {
        send(messages.reminded(listed, address));
      } catch (error) {
        if (!(error instanceof desk.NotSent)) throw error;
        refused.push(address);
      }
    }
  }
  return refused;
}
