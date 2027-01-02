// The desk's rules: which team, how fast, and where a ticket is.

import * as categories from './categories.ts';
import { HOUR, type SlaDeadline } from './deadline.ts';
import { TO_ANSWER, words, type State } from './state.ts';
import type { Ticket, TicketRow } from './ticket.ts';

// How many open tickets a team has room for.
const ROOM: Record<string, number> = {
  'On call': 2,
  Billing: 3,
  Technical: 4,
};

// `taken` has the name of a team for every open ticket.
function full(team: string, taken: string[]): boolean {
  return taken.filter((each) => each === team).length >= ROOM[team]!;
}

// The team that takes a new ticket. If it is full, General does.
export function route(
  category: string,
  priority: string,
  taken: string[],
): string {
  if (priority === 'urgent') {
    return full('On call', taken) ? 'General' : 'On call';
  }
  for (const [team, inside] of Object.entries(categories.TEAMS)) {
    if (inside.some((part) => part.has(category))) {
      return full(team, taken) ? 'General' : team;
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

export const PRIORITIES = ['urgent', 'high', 'normal', 'low', 'vip'];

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
  const aCrash = categories.CRASH.has(facts.category);
  return aCrash ? usual(facts) / 2 : null;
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

// The state of a ticket, in the words of the page.
export function status(ticket: Ticket | TicketRow): string {
  return words(ticket);
}

// Only the agent who has the ticket may see its customer.
export function maySee(
  ticket: { assignee: string | null },
  agent: string,
): boolean {
  return ticket.assignee === agent;
}

// All that a rule about the deadline looks at.
export type Due = {
  deadline: SlaDeadline;
  state: State;
};

// The desk still has to answer, and the deadline has passed.
export function late(ticket: Due, now: number): boolean {
  return TO_ANSWER.has(ticket.state) && ticket.deadline.due < now;
}

// The desk still has to answer, within the next hour.
export function soon(ticket: Due, now: number): boolean {
  const { due } = ticket.deadline;
  return TO_ANSWER.has(ticket.state) && now <= due && due <= now + HOUR;
}
