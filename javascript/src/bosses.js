// Who looks after a ticket that nobody answers in time.

/**
 * The name of the person who looks after a ticket this late.
 * @param {number} late
 * @returns {string}
 */
export function helper(late) {
  if (late < 2) return 'Frida';
  return 'Theo';
}
