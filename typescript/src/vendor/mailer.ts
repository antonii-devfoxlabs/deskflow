// The mail provider's SDK, version 2. No email leaves: see the outbox.

export type Email = {
  from: string;
  to: string[];
  subject: string;
  text: string;
};

// Every email the provider was handed, by any Mailer, oldest first.
export const outbox: Email[] = [];

export class Mailer {
  readonly account: string;

  constructor(account: string) {
    this.account = account;
  }

  send(email: Email): void {
    outbox.push({ ...email });
  }
}
