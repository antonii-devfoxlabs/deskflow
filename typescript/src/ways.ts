// The ways to give the agents the tickets that nobody has.

import type { TicketRow } from './ticket.ts';

// Each agent who is at work, and how many tickets they have now.
export type Loads = ReadonlyMap<string, number>;

// How many of these tickets each agent has.
export function count(
  active: TicketRow[],
  agents: Iterable<string>,
): Map<string, number> {
  const owners = active.map((ticket) => ticket.assignee);
  const has = (agent: string) =>
    owners.filter((owner) => owner === agent).length;
  return new Map([...agents].map((agent) => [agent, has(agent)]));
}

// One way to choose the agent for the next ticket. `given` is how many
// tickets are out already. A way never says which way comes next.
export type Way = (loads: Loads, given: number) => string;

// One agent after the other, in the order of the list.
export const turns: Way = (loads, given) =>
  [...loads.keys()][given % loads.size]!;

// The agent who has the fewest tickets now.
export const fewest: Way = (loads) => {
  const least = Math.min(...loads.values());
  return [...loads.keys()].find((agent) => loads.get(agent) === least)!;
};

// The words for the two ways. Whoever starts the morning picks one.
export const WAYS: ReadonlyMap<string, Way> = new Map([
  ['turns', turns],
  ['fewest', fewest],
]);
