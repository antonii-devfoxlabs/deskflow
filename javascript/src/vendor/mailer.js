// The mail provider's SDK. No email leaves: see the outbox.

// Every email the provider was handed, by any Mailer, oldest first.
export const outbox = [];

export class Mailer {
  constructor(account) {
    this.account = account;
  }

  send(email) {
    outbox.push({ ...email });
  }
}
