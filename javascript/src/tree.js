// What can stand in the list of categories, and what it must answer.

/**
 * Anything that can stand in the list of categories.
 * @typedef {object} Category
 * @property {(name: string) => boolean} has
 *   Is it the name of this category, or of one inside it?
 * @property {() => number} count
 *   How many categories can an agent choose here?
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

  count() {
    return 1;
  }

  lines() {
    return [this.name];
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
}
