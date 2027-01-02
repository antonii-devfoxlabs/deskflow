// An email address, and what the desk can do with one.

// One email address, checked when it is made. It never changes.
export class Email {
  constructor(text) {
    // One @ with something on both sides, and no space.
    if (!/^[^@\s]+@[^@\s]+$/.test(text)) {
      throw new Error(`${text} is not an email address`);
    }
    this.text = text;
    Object.freeze(this);
  }

  equals(other) {
    return other instanceof Email && other.text === this.text;
  }

  // The first letter only, for a screen that others can read.
  hidden() {
    const [name, domain] = this.text.split('@');
    return `${name[0]}***@${domain}`;
  }
}
