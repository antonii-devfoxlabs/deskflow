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

// How many hours the desk has to answer.
export function hours({ priority, plan }: Facts): number {
  let answerIn: number;
  if (priority === 'urgent') {
    answerIn = 2;
  } else if (priority === 'high') {
    answerIn = 8;
  } else if (priority === 'normal') {
    answerIn = 24;
  } else {
    answerIn = 72;
  }
  if (plan === 'business') {
    answerIn /= 2;
  }
  return answerIn;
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
