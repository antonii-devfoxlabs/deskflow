// The desk's rules: which team, how fast, and where a ticket is.

// Each team's categories, and the sub-categories under each of them.
const TEAMS = {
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
export function route(category, priority) {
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

/**
 * What a rule about the answer time may look at.
 * @typedef {object} Facts
 * @property {string} category
 * @property {string} priority
 * @property {string} plan
 */

/**
 * A limit answers the most hours a ticket may wait, or null when it has
 * nothing to say about this ticket. It must answer for every ticket: it
 * never throws an error, never answers 0 or less, and changes nothing.
 * @callback Limit
 * @param {Facts} facts
 * @returns {number | null}
 */

const HOURS = new Map([
  ['urgent', 2],
  ['high', 8],
  ['normal', 24],
]);

// Every ticket has a limit, by its priority: 72 hours if not listed.
function usual({ priority }) {
  return HOURS.get(priority) ?? 72;
}

// On the business plan, a customer waits half as long.
function business(facts) {
  return facts.plan === 'business' ? usual(facts) / 2 : null;
}

// A vip ticket waits one hour, on every plan.
function vip({ priority }) {
  return priority === 'vip' ? 1 : null;
}

// A customer who cannot log in waits four hours at most.
function locked({ category }) {
  return ['login', 'password'].includes(category) ? 4 : null;
}

/** @type {Limit[]} */
export const LIMITS = [
  // One on each line, so a new limit only adds a line.
  usual,
  business,
  vip,
  locked,
];

/**
 * How many hours the desk has to answer: the shortest limit.
 * @param {Facts} facts
 * @returns {number}
 */
export function hours(facts) {
  const answers = LIMITS.map((limit) => limit(facts));
  return Math.min(...answers.filter((answer) => answer !== null));
}

export function status(ticket) {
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
