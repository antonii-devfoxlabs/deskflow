// An email address, and what the desk can do with one.

import * as rules from './rules.ts';

// One email address, checked when it is made.
export class Email {
  text: string;

  constructor(text: string) {
    if (!rules.isAddress(text)) {
      throw new Error(`${text} is not an email address`);
    }
    this.text = text;
  }

  // Keep the first letter, for a screen that others can read.
  hide(): void {
    const [name, domain] = this.text.split('@');
    this.text = `${name![0]}***@${domain}`;
  }
}
