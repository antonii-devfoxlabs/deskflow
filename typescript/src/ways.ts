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

// One way to choose the agent for a ticket.
export interface Way {
  // The agent for the next ticket; `given` are out already.
  pick(loads: Loads, given: number): string;
  // The way for the ticket after that one.
  after(loads: Loads, given: number): Way;
}

// One agent after the other, in the order of the list.
export class Turns implements Way {
  pick(loads: Loads, given: number): string {
    return [...loads.keys()][given % loads.size]!;
  }

  after(loads: Loads, given: number): Way {
    // Everybody has a new ticket, and there are more: a busy day.
    return given === loads.size ? new Fewest() : this;
  }
}

// The agent who has the fewest tickets now.
export class Fewest implements Way {
  pick(loads: Loads, given: number): string {
    const fewest = Math.min(...loads.values());
    return [...loads.keys()].find((agent) => loads.get(agent) === fewest)!;
  }

  after(loads: Loads, given: number): Way {
    return this;
  }
}
