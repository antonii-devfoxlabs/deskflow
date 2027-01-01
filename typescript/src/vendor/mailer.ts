// The mail provider's SDK, version 2. No email leaves: see the outbox.

export type Email = {
  from: string;
  to: string[];
  subject: string;
  text: string;
};

// Every email the provider was handed, by any Mailer, oldest first.
export const outbox: Email[] = [];

// The provider does not take this email.
export class Refused extends Error {
  override name = 'Refused';
}

export class Mailer {
  readonly account: string;

  constructor(account: string) {
    this.account = account;
  }

  send(email: Email): void {
    for (const address of email.to) {
      if (!address.includes('@')) {
        throw new Refused(`${address} is not an address`);
      }
    }
    outbox.push({ ...email });
  }
}
