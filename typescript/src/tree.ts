// What can stand in the list of categories, and what it must answer.

// Anything that can stand in the list of categories. A loop over it gives
// the names an agent can choose, one after the other.
export interface Category extends Iterable<string> {
  // Is it the name of this category, or of one inside it?
  has(name: string): boolean;
  // How many categories can an agent choose here?
  count(): number;
  // What an agent reads, one line for each category.
  lines(): string[];
  // How many letters has the longest name here?
  longest(): number;
  // What the manager reads: each name, and its open tickets.
  rows(numbers: ReadonlyMap<string, number>, width: number): string[];
}

// One category, with nothing inside it.
export class Single implements Category {
  readonly name: string;

  constructor(name: string) {
    this.name = name;
  }

  has(name: string): boolean {
    return name === this.name;
  }

  count(): number {
    return 1;
  }

  lines(): string[] {
    return [this.name];
  }

  longest(): number {
    return this.name.length;
  }

  rows(numbers: ReadonlyMap<string, number>, width: number): string[] {
    return [`${this.name.padEnd(width)}  ${numbers.get(this.name) ?? 0}`];
  }

  *[Symbol.iterator](): Generator<string> {
    yield this.name;
  }
}

// Nobody chooses it any more, but old tickets still have it.
export class Retired implements Category {
  readonly name: string;

  constructor(name: string) {
    this.name = name;
  }

  has(name: string): boolean {
    return name === this.name;
  }

  count(): number {
    return 0;
  }

  lines(): string[] {
    return [];
  }

  longest(): number {
    return 0;
  }

  rows(): string[] {
    return [];
  }

  *[Symbol.iterator](): Generator<string> {}
}

// A category with more categories inside it.
export class Group implements Category {
  readonly name: string;
  readonly inside: readonly Category[];

  constructor(name: string, inside: readonly Category[]) {
    this.name = name;
    this.inside = inside;
  }

  has(name: string): boolean {
    return name === this.name || this.inside.some((part) => part.has(name));
  }

  count(): number {
    return 1 + this.inside.reduce((sum, part) => sum + part.count(), 0);
  }

  lines(): string[] {
    const lines = [this.name];
    for (const part of this.inside) {
      lines.push(...part.lines().map((line) => `  ${line}`));
    }
    return lines;
  }

  longest(): number {
    const inside = this.inside.map((part) => part.longest());
    return Math.max(this.name.length, ...inside);
  }

  rows(numbers: ReadonlyMap<string, number>, width: number): string[] {
    const rows = [this.name];
    for (const part of this.inside) {
      rows.push(...part.rows(numbers, width));
    }
    return rows;
  }

  *[Symbol.iterator](): Generator<string> {
    yield this.name;
    for (const part of this.inside) {
      yield* part;
    }
  }
}

// The error codes of the app: a letter and a number, from 1 up.
export class Codes implements Category {
  readonly letter: string;
  readonly last: number;

  constructor(letter: string, last: number) {
    this.letter = letter;
    this.last = last;
  }

  has(name: string): boolean {
    for (let number = 1; number <= this.last; number += 1) {
      if (name === `${this.letter}${number}`) {
        return true;
      }
    }
    return false;
  }

  count(): number {
    return this.last;
  }

  lines(): string[] {
    return [`${this.letter}1 to ${this.letter}${this.last}`];
  }

  longest(): number {
    return `${this.letter}${this.last}`.length;
  }

  rows(numbers: ReadonlyMap<string, number>, width: number): string[] {
    const rows: string[] = [];
    for (let number = 1; number <= this.last; number += 1) {
      const name = `${this.letter}${number}`;
      rows.push(`${name.padEnd(width)}  ${numbers.get(name) ?? 0}`);
    }
    return rows;
  }

  *[Symbol.iterator](): Generator<string> {
    for (let number = 1; number <= this.last; number += 1) {
      yield `${this.letter}${number}`;
    }
  }
}
