// Which team takes a new ticket. Every team answers for itself.

import * as categories from './categories.ts';
import { DeskError } from './errors.ts';
import type { Facts } from './rules.ts';

// A team, and its answer about one ticket. `taken` has the name of a
// team for every open ticket.
export type Team = {
  name: string;
  canTake: (facts: Facts, taken: string[]) => boolean;
};

// A team, its room for open tickets, and what it is for.
function team(
  name: string,
  room: number,
  about: (facts: Facts) => boolean,
): Team {
  return {
    name,
    canTake(facts, taken) {
      const open = taken.filter((each) => each === name).length;
      return about(facts) && open < room;
    },
  };
}

// A team is for the categories that it has in `categories`.
function knows(name: string): (facts: Facts) => boolean {
  const inside = categories.TEAMS[name]!;
  return ({ category }) => inside.some((part) => part.has(category));
}

export const CHAIN: Team[] = [
  team('On call', 2, ({ priority }) => priority === 'urgent'),
  team('Billing', 3, knows('Billing')),
  team('Technical', 4, knows('Technical')),
  team('Helpers', 3, ({ category }) =>
    ['login', 'password'].includes(category),
  ),
  // The last team takes everything, and it is never full.
  team('General', Infinity, () => true),
];

// Ask one team after the other. The first that says yes takes it.
export function route(facts: Facts, taken: string[]): string {
  for (const team of CHAIN) {
    if (team.canTake(facts, taken)) return team.name;
  }
  throw new DeskError('no team can take this ticket');
}
