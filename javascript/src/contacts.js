// Where each person wants to hear from the desk.

/**
 * One channel, and the person's address there.
 * @typedef {object} Contact
 * @property {'email' | 'chat' | 'sms' | 'push'} channel
 * @property {string} to
 */

// Whoever is not on this list gets an email.
const CONTACTS = new Map([
  ['ada@example.com', { channel: 'chat', to: '@ada' }],
  ['ben@example.com', { channel: 'sms', to: '+44 7700 900456' }],
  ['grace@example.com', { channel: 'push', to: 'phone-17' }],
]);

/**
 * How to reach the person with this email address.
 * @param {string} email
 * @returns {Contact}
 */
export function find(email) {
  return CONTACTS.get(email) ?? { channel: 'email', to: email };
}
