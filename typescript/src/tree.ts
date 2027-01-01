// What can stand in the list of categories, and what it must answer.

// Anything that can stand in the list of categories.
export interface Category {
  // Is it the name of this category, or of one inside it?
  has(name: string): boolean;
  // How many categories can an agent choose here?
  count(): number;
  // What an agent reads, one line for each category.
  lines(): string[];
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
}
