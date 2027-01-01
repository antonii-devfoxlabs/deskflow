// The desk's rules: which team, how fast, and where a ticket is.

// Each team's categories, the sub-categories under each of them, and the
// parts of a sub-category. An empty list: it has no parts.
export const TEAMS = {
  Billing: {
    payments: { refund: [], receipt: [] },
    plans: { upgrade: [], cancel: [] },
  },
  Technical: {
    account: { login: [], password: [] },
    app: { crash: ['startup', 'upload'], slow: [] },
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
      for (const [subcategory, parts] of Object.entries(subcategories)) {
        if (category === subcategory) {
          return team;
        }
        for (const part of parts) {
          if (category === part) {
            return team;
          }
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
 * nothing to say about this ticket. You can ask it about any ticket: it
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

// When the app crashes, a customer waits half as long.
function crash(facts) {
  return facts.category === 'crash' ? usual(facts) / 2 : null;
}

/**
 * A limit with one number, the same for every ticket it is about.
 * @typedef {object} Fixed
 * @property {string} text
 * @property {number} most
 * @property {Limit} limit
 */

/**
 * @param {string} text
 * @param {number} most
 * @param {(facts: Facts) => boolean} about
 * @returns {Fixed}
 */
function fixed(text, most, about) {
  return { text, most, limit: (facts) => (about(facts) ? most : null) };
}

/** @type {Fixed[]} */
export const FIXED = [
  fixed('A vip ticket', 1, ({ priority }) => priority === 'vip'),
  fixed('A customer who cannot log in', 4, ({ category }) =>
    ['login', 'password'].includes(category),
  ),
];

/** @type {Limit[]} */
export const LIMITS = [
  // One on each line, so a new limit only adds a line.
  usual,
  business,
  crash,
  ...FIXED.map((row) => row.limit),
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

// The desk still has to answer, and the deadline has passed.
export function late(ticket, now) {
  return needsAnAnswer(ticket) && ticket.due < now;
}

// The desk still has to answer, within the next hour.
export function soon(ticket, now) {
  return (
    needsAnAnswer(ticket) && now <= ticket.due && ticket.due <= now + 3_600
  );
}

function needsAnAnswer(ticket) {
  return !ticket.waiting && !ticket.closed;
}
