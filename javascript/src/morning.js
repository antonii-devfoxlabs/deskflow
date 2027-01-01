// Every morning: one email to each agent, with their open tickets.

import * as desk from './desk.js';
import * as emails from './emails.js';
import * as rules from './rules.js';
import * as storage from './storage.js';

/** @import { Send } from './desk.js' */

/**
 * Send each agent their open tickets; return the refused addresses.
 * @param {Send} send
 * @returns {string[]}
 */
export function remind(database, send) {
  const refused = [];
  const tickets = storage.active(database);
  for (const [agent, address] of desk.AGENTS) {
    const mine = tickets.filter((ticket) => ticket.assignee === agent);
    if (mine.length > 0) {
      const listed = mine.map((ticket) => [ticket, rules.status(ticket)]);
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
