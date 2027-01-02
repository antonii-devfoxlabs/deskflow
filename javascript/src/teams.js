// Which team takes a new ticket. Every team answers for itself.

import * as categories from './categories.js';

/**
 * @import { Facts } from './rules.js'
 */

/**
 * A team, and its answer about one ticket. `taken` has the name of a
 * team for every open ticket.
 * @typedef {object} Team
 * @property {string} name
 * @property {(facts: Facts, taken: string[]) => boolean} canTake
 */

/**
 * A team, its room for open tickets, and what it is for.
 * @param {string} name
 * @param {number} room
 * @param {(facts: Facts) => boolean} about
 * @returns {Team}
 */
function team(name, room, about) {
  return {
    name,
    canTake(facts, taken) {
      const open = taken.filter((each) => each === name).length;
      return about(facts) && open < room;
    },
  };
}

/**
 * A team is for the categories that it has in `categories`.
 * @param {string} name
 * @returns {(facts: Facts) => boolean}
 */
function knows(name) {
  const inside = categories.TEAMS[name];
  return ({ category }) => inside.some((part) => part.has(category));
}

/** @type {Team[]} */
export const CHAIN = [
  team('On call', 2, ({ priority }) => priority === 'urgent'),
  team('Billing', 3, knows('Billing')),
  team('Technical', 4, knows('Technical')),
  // The last team takes everything, and it is never full.
  team('General', Infinity, () => true),
];
