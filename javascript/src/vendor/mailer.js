// The mail provider's SDK, version 2. No email leaves: see the outbox.

// Every email the provider was handed, by any Mailer, oldest first.
export const outbox = [];

export class Mailer {
  constructor(account) {
    this.account = account;
  }

  send({ from, to, subject, text }) {
    if (!Array.isArray(to)) {
      throw new TypeError('to must be a list of addresses');
    }
    outbox.push({ from, to, subject, text });
  }
}
