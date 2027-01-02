// Who decides, when an agent may not or when nobody answers.

import { DeskError } from './errors.ts';

// They get no tickets, so they are not with the agents.
export const BOSSES: ReadonlyMap<string, string> = new Map([
  ['Frida', 'frida@example.com'],
  ['Theo', 'theo@example.com'],
]);

// The name of the person who may give back this much money.
export function approver(asks: string, euros: number): string {
  if (asks === 'Theo') {
    if (euros <= 5_000) return 'Theo';
  } else if (asks === 'Frida') {
    if (euros <= 500) return 'Frida';
    if (euros <= 5_000) return 'Theo';
  } else {
    if (euros <= 50) return asks;
    if (euros <= 500) return 'Frida';
    if (euros <= 5_000) return 'Theo';
  }
  throw new DeskError('nobody at the desk may decide this');
}

// The name of the person who looks after a ticket this late.
export function helper(late: number): string {
  if (late < 2) return 'Frida';
  return 'Theo';
}
