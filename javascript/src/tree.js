// What can stand in the list of categories, and what it must answer.

/**
 * Anything that can stand in the list of categories. A loop over it gives
 * the names an agent can choose, one after the other.
 * @typedef {object} Category
 * @property {(name: string) => boolean} has
 *   Is it the name of this category, or of one inside it?
 * @property {() => number} count
 *   How many categories can an agent choose here?
 * @property {() => string[]} lines
 *   What an agent reads, one line for each category.
 * @property {() => number} longest
 *   How many letters has the longest name here?
 * @property {(numbers: Map<string, number>, width: number) => string[]} rows
 *   What the manager reads: each name, and its open tickets.
 */

// One category, with nothing inside it.
export class Single {
  constructor(name) {
    this.name = name;
  }

  has(name) {
    return name === this.name;
  }

  count() {
    return 1;
  }

  lines() {
    return [this.name];
  }

  longest() {
    return this.name.length;
  }

  rows(numbers, width) {
    return [`${this.name.padEnd(width)}  ${numbers.get(this.name) ?? 0}`];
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

  count() {
    return 0;
  }

  lines() {
    return [];
  }

  longest() {
    return 0;
  }

  rows() {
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

  count() {
    return 1 + this.inside.reduce((sum, part) => sum + part.count(), 0);
  }

  lines() {
    const lines = [this.name];
    for (const part of this.inside) {
      lines.push(...part.lines().map((line) => `  ${line}`));
    }
    return lines;
  }

  longest() {
    const inside = this.inside.map((part) => part.longest());
    return Math.max(this.name.length, ...inside);
  }

  rows(numbers, width) {
    const rows = [this.name];
    for (const part of this.inside) {
      rows.push(...part.rows(numbers, width));
    }
    return rows;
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

  count() {
    return this.last;
  }

  lines() {
    return [`${this.letter}1 to ${this.letter}${this.last}`];
  }

  longest() {
    return `${this.letter}${this.last}`.length;
  }

  rows(numbers, width) {
    const rows = [];
    for (let number = 1; number <= this.last; number += 1) {
      const name = `${this.letter}${number}`;
      rows.push(`${name.padEnd(width)}  ${numbers.get(name) ?? 0}`);
    }
    return rows;
  }

  *[Symbol.iterator]() {
    for (let number = 1; number <= this.last; number += 1) {
      yield `${this.letter}${number}`;
    }
  }
}
