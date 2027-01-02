// The ways to give the agents the tickets that nobody has. Each way gets
// `loads`, a Map with each agent who is at work and how many tickets they
// have now. `given` is how many tickets are out already.

// How many of these tickets each agent has.
export function count(active, agents) {
  const owners = active.map((ticket) => ticket.assignee);
  const has = (agent) => owners.filter((owner) => owner === agent).length;
  return new Map([...agents].map((agent) => [agent, has(agent)]));
}

// One agent after the other, in the order of the list.
export class Turns {
  pick(loads, given) {
    return [...loads.keys()][given % loads.size];
  }

  // The way for the next ticket.
  after(loads, given) {
    // Everybody has a new ticket, and there are more: a busy day.
    return given === loads.size ? new Fewest() : this;
  }
}

// The agent who has the fewest tickets now.
export class Fewest {
  pick(loads, given) {
    const fewest = Math.min(...loads.values());
    return [...loads.keys()].find((agent) => loads.get(agent) === fewest);
  }

  after(loads, given) {
    return this;
  }
}
