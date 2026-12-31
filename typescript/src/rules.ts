// The desk's rules: which team, how fast, and where a ticket is.

import type { Ticket } from './ticket.ts';

// Each team's categories, and the sub-categories under each of them.
const TEAMS: Record<string, Record<string, string[]>> = {
  Billing: {
    payments: ['refund', 'receipt'],
    plans: ['upgrade', 'cancel'],
  },
  Technical: {
    account: ['login', 'password'],
    app: ['crash', 'slow'],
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
      for (const subcategory of subcategories) {
        if (category === subcategory) {
          return team;
        }
      }
    }
  }
  return 'General';
}

// What a rule about the answer time may look at.
export type Facts = { category: string; priority: string; plan: string };

// A limit answers the most hours a ticket may wait, or null when it has
// nothing to say about this ticket. It must answer for every ticket: it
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

// A vip ticket waits one hour, on every plan.
function vip({ priority }: Facts): number | null {
  return priority === 'vip' ? 1 : null;
}

// A customer who cannot log in waits four hours at most.
function locked({ category }: Facts): number | null {
  return ['login', 'password'].includes(category) ? 4 : null;
}

export const LIMITS: Limit[] = [
  // One on each line, so a new limit only adds a line.
  usual,
  business,
  vip,
  locked,
];

// How many hours the desk has to answer: the shortest limit.
export function hours(facts: Facts): number {
  const answers = LIMITS.map((limit) => limit(facts));
  return Math.min(...answers.filter((answer) => answer !== null));
}

export function status(ticket: Ticket): string {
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
