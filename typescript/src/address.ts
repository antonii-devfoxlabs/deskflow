// An email address, and what the desk can do with one.

import * as rules from './rules.ts';

// One email address, checked when it is made. It never changes.
export class Email {
  readonly text: string;

  constructor(text: string) {
    if (!rules.isAddress(text)) {
      throw new Error(`${text} is not an email address`);
    }
    this.text = text;
    Object.freeze(this);
  }

  // The first letter only, for a screen that others can read.
  hidden(): string {
    const [name, domain] = this.text.split('@');
    return `${name![0]}***@${domain}`;
  }
}
