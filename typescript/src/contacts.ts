// Where each person wants to hear from the desk.

// One channel, and the person's address there.
export type Contact = {
  readonly channel: 'email' | 'chat' | 'sms' | 'push';
  readonly to: string;
};

// Whoever is not on this list gets an email.
const CONTACTS = new Map<string, Contact>([
  ['ada@example.com', { channel: 'chat', to: '@ada' }],
  ['ben@example.com', { channel: 'sms', to: '+44 7700 900456' }],
  ['grace@example.com', { channel: 'push', to: 'phone-17' }],
]);

// How to reach the person with this email address.
export function find(email: string): Contact {
  return CONTACTS.get(email) ?? { channel: 'email', to: email };
}
