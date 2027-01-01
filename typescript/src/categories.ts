// The categories of every team, and two questions we ask about them.

// A category is only a name, or it is a group.
export type Category = string | Group;

// A category with more categories inside it.
export type Group = {
  readonly name: string;
  readonly inside: readonly Category[];
  // Nobody chooses it any more, but old tickets still have it.
  readonly retired?: boolean;
};

const UPLOAD: Group = { name: 'upload', inside: ['photo', 'video'] };

export const CRASH: Group = {
  name: 'crash',
  inside: ['startup', UPLOAD],
};

export const TEAMS: Record<string, Category[]> = {
  Billing: [
    {
      name: 'payments',
      inside: ['refund', { name: 'receipt', inside: [], retired: true }],
    },
    { name: 'plans', inside: ['upgrade', 'cancel'] },
  ],
  Technical: [
    { name: 'account', inside: ['login', 'password'] },
    { name: 'app', inside: [CRASH, 'slow'] },
  ],
};

// Is it the name of this category, or of one inside it?
export function has(category: Category, name: string): boolean {
  if (typeof category === 'string') {
    return category === name;
  }
  if (category.name === name) {
    return true;
  }
  return category.inside.some((part) => has(part, name));
}

// How many categories can an agent choose here?
export function count(category: Category): number {
  if (typeof category === 'string') {
    return 1;
  }
  return 1 + category.inside.reduce((sum, part) => sum + count(part), 0);
}
