// What can stand in the list of categories, and what it must answer.

/**
 * Anything that can stand in the list of categories. A loop over it gives
 * the names an agent can choose, one after the other.
 * @typedef {object} Category
 * @property {(name: string) => boolean} has
 *   Is it the name of this category, or of one inside it?
 * @property {() => string[]} lines
 *   What an agent reads, one line for each category.
 */

// One category, with nothing inside it.
export class Single {
  constructor(name) {
    this.name = name;
  }

  has(name) {
    return name === this.name;
  }

  lines() {
    return [this.name];
  }

  *[Symbol.iterator]() {
    yield this.name;
  }
}

// Nobody chooses it any more, but old tickets still have it.
export class Retired {
  constructor(name) {
    this.name = name;
  }

  has(name) {
    return name === this.name;
  }

  lines() {
    return [];
  }

  *[Symbol.iterator]() {}
}

// A category with more categories inside it.
export class Group {
  /**
   * @param {string} name
   * @param {Category[]} inside
   */
  constructor(name, inside) {
    this.name = name;
    this.inside = inside;
  }

  has(name) {
    return name === this.name || this.inside.some((part) => part.has(name));
  }

  lines() {
    const lines = [this.name];
    for (const part of this.inside) {
      lines.push(...part.lines().map((line) => `  ${line}`));
    }
    return lines;
  }

  *[Symbol.iterator]() {
    yield this.name;
    for (const part of this.inside) {
      yield* part;
    }
  }
}

// The error codes of the app: a letter and a number, from 1 up.
export class Codes {
  constructor(letter, last) {
    this.letter = letter;
    this.last = last;
  }

  has(name) {
    for (let number = 1; number <= this.last; number += 1) {
      if (name === `${this.letter}${number}`) {
        return true;
      }
    }
    return false;
  }

  lines() {
    return [`${this.letter}1 to ${this.letter}${this.last}`];
  }

  *[Symbol.iterator]() {
    for (let number = 1; number <= this.last; number += 1) {
      yield `${this.letter}${number}`;
    }
  }
}
