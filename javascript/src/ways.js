// The ways to give the agents the tickets that nobody has.

/**
 * One way to choose the agent for the next ticket. `loads` is a Map with
 * each agent who is at work, and how many tickets they have now. `given`
 * is how many tickets are out already. A way never says which way comes
 * next.
 * @callback Way
 * @param {Map<string, number>} loads
 * @param {number} given
 * @returns {string} the agent's name
 */

// How many of these tickets each agent has.
export function count(active, agents) {
  const owners = active.map((ticket) => ticket.assignee);
  const has = (agent) => owners.filter((owner) => owner === agent).length;
  return new Map([...agents].map((agent) => [agent, has(agent)]));
}

// One agent after the other, in the order of the list.
export function turns(loads, given) {
  return [...loads.keys()][given % loads.size];
}

// The agent who has the fewest tickets now.
export function fewest(loads) {
  const least = Math.min(...loads.values());
  return [...loads.keys()].find((agent) => loads.get(agent) === least);
}

// The words for the two ways. Whoever starts the morning picks one.
export const WAYS = new Map([
  ['turns', turns],
  ['fewest', fewest],
]);
