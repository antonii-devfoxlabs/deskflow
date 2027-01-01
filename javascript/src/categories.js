// The categories of every team, and two questions we ask about them.

/**
 * A category is only a name, or it is a group.
 * @typedef {string | Group} Category
 */

/**
 * A category with more categories inside it.
 * @typedef {object} Group
 * @property {string} name
 * @property {Category[]} inside
 * @property {boolean} [retired]
 *   Nobody chooses it any more, but old tickets still have it.
 */

/** @type {Group} */
const UPLOAD = { name: 'upload', inside: ['photo', 'video'] };

/** @type {Group} */
export const CRASH = {
  name: 'crash',
  inside: ['startup', UPLOAD],
};

/** @type {Record<string, Category[]>} */
export const TEAMS = {
  Billing: [
    {
      name: 'payments',
      inside: ['refund', { name: 'receipt', inside: [], retired: true }],
    },
    { name: 'plans', inside: ['upgrade', 'cancel'] },
  ],
  Technical: [
    { name: 'account', inside: ['login', 'password'] },
    { name: 'app', inside: [CRASH, 'slow'] },
  ],
};

/**
 * Is it the name of this category, or of one inside it?
 * @param {Category} category
 * @param {string} name
 * @returns {boolean}
 */
export function has(category, name) {
  if (typeof category === 'string') {
    return category === name;
  }
  if (category.name === name) {
    return true;
  }
  return category.inside.some((part) => has(part, name));
}

/**
 * How many categories can an agent choose here?
 * @param {Category} category
 * @returns {number}
 */
export function count(category) {
  if (typeof category === 'string') {
    return 1;
  }
  return 1 + category.inside.reduce((sum, part) => sum + count(part), 0);
}
