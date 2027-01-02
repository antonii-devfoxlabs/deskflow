// An email address, and what the desk can do with one.

// One email address. Two of them with one text are equal. The text is
// always in small letters: here, a capital letter makes no other address.
export class Email {
  readonly text: string;

  constructor(text: string) {
    // One @ with something on both sides, and no space.
    if (!/^[^@\s]+@[^@\s]+$/.test(text)) {
      throw new Error(`${text} is not an email address`);
    }
    this.text = text.toLowerCase();
    Object.freeze(this);
  }

  equals(other: Email): boolean {
    return other.text === this.text;
  }

  // The first letter only, for a screen that others can read.
  hidden(): string {
    const [name, domain] = this.text.split('@');
    return `${name![0]}***@${domain}`;
  }
}
