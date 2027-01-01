// The desk's rules: which team, how fast, and where a ticket is.

import type { Ticket, TicketRow } from './ticket.ts';

// Each team's categories, the sub-categories under each of them, and the
// parts of a sub-category. An empty list: it has no parts.
export const TEAMS: Record<
  string,
  Record<string, Record<string, string[]>>
> = {
  Billing: {
    payments: { refund: [], receipt: [] },
    plans: { upgrade: [], cancel: [] },
  },
  Technical: {
    account: { login: [], password: [] },
    app: { crash: ['startup', 'upload'], slow: [] },
  },
};

// The team that takes a new ticket.
export function route(category: string, priority: string): string {
  if (priority === 'urgent') {
    return 'On call';
  }
  for (const [team, categories] of Object.entries(TEAMS)) {
    for (const [name, subcategories] of Object.entries(categories)) {
      if (category === name) {
        return team;
      }
      for (const [subcategory, parts] of Object.entries(subcategories)) {
        if (category === subcategory) {
          return team;
        }
        for (const part of parts) {
          if (category === part) {
            return team;
          }
        }
      }
    }
  }
  return 'General';
}

// What a rule about the answer time may look at.
export type Facts = { category: string; priority: string; plan: string };

// A limit answers the most hours a ticket may wait, or null when it has
// nothing to say about this ticket. You can ask it about any ticket: it
// never throws an error, never answers 0 or less, and changes nothing.
type Limit = (facts: Facts) => number | null;

const HOURS = new Map([
  ['urgent', 2],
  ['high', 8],
  ['normal', 24],
]);

// Every ticket has a limit, by its priority: 72 hours if not listed.
function usual({ priority }: Facts): number {
  return HOURS.get(priority) ?? 72;
}

// On the business plan, a customer waits half as long.
function business(facts: Facts): number | null {
  return facts.plan === 'business' ? usual(facts) / 2 : null;
}

// When the app crashes, a customer waits half as long.
function crash(facts: Facts): number | null {
  return facts.category === 'crash' ? usual(facts) / 2 : null;
}

// A limit with one number, the same for every ticket it is about.
export type Fixed = { text: string; most: number; limit: Limit };

function fixed(
  text: string,
  most: number,
  about: (facts: Facts) => boolean,
): Fixed {
  return { text, most, limit: (facts) => (about(facts) ? most : null) };
}

export const FIXED: Fixed[] = [
  fixed('A vip ticket', 1, ({ priority }) => priority === 'vip'),
  fixed('A customer who cannot log in', 4, ({ category }) =>
    ['login', 'password'].includes(category),
  ),
];

export const LIMITS: Limit[] = [
  // One on each line, so a new limit only adds a line.
  usual,
  business,
  crash,
  ...FIXED.map((row) => row.limit),
];

// How many hours the desk has to answer: the shortest limit.
export function hours(facts: Facts): number {
  const answers = LIMITS.map((limit) => limit(facts));
  return Math.min(...answers.filter((answer) => answer !== null));
}

export function status(ticket: Ticket | TicketRow): string {
  if (ticket.closed) {
    return 'closed';
  }
  if (ticket.waiting) {
    return 'waiting for the customer';
  }
  if (ticket.started) {
    return 'in progress';
  }
  return 'open';
}

// All that a rule about the deadline looks at.
export type Due = { due: number; waiting: number; closed: number };

// The desk still has to answer, and the deadline has passed.
export function late(ticket: Due, now: number): boolean {
  return needsAnAnswer(ticket) && ticket.due < now;
}

// The desk still has to answer, within the next hour.
export function soon(ticket: Due, now: number): boolean {
  return (
    needsAnAnswer(ticket) && now <= ticket.due && ticket.due <= now + 3_600
  );
}

function needsAnAnswer(ticket: Due): boolean {
  return !ticket.waiting && !ticket.closed;
}
