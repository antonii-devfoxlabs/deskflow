// The categories of every team, and the one question we ask about them.

/**
 * A category is only a name, or it is a group.
 * @typedef {string | Group} Category
 */

/**
 * A category with more categories inside it.
 * @typedef {object} Group
 * @property {string} name
 * @property {Category[]} inside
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
    { name: 'payments', inside: ['refund', 'receipt'] },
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
