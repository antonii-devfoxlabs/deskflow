// The SMS provider's SDK. No SMS leaves: see the list texts.

// The longest SMS that the provider takes, in characters.
export const LIMIT = 160;

export type Text = { number: string; words: string };

// Every SMS the provider was handed, by any Sms, oldest first.
export const texts: Text[] = [];

// The provider does not take this SMS.
export class Rejected extends Error {
  override name = 'Rejected';
}

export class Sms {
  readonly account: string;

  constructor(account: string) {
    this.account = account;
  }

  text(number: string, words: string): void {
    if (!number.startsWith('+')) {
      throw new Rejected(`${number} is not a phone number`);
    }
    if (words.length > LIMIT) {
      throw new Rejected(
        `${words.length} characters do not fit into one SMS`,
      );
    }
    texts.push({ number, words });
  }
}
