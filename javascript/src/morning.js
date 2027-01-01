// Every morning: one message to each agent, with their open tickets.

import * as desk from './desk.js';
import * as messages from './messages.js';
import * as rules from './rules.js';

/** @import { Send, TicketRepository } from './desk.js' */

/**
 * Send each agent their open tickets; return the refused addresses.
 * @param {TicketRepository} tickets
 * @param {Send} send
 * @returns {string[]}
 */
export function remind(tickets, send) {
  const refused = [];
  const active = tickets.active();
  for (const [agent, address] of desk.AGENTS) {
    const mine = active.filter((ticket) => ticket.assignee === agent);
    if (mine.length > 0) {
      const listed = mine.map((ticket) => [ticket, rules.status(ticket)]);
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
