// Who looks after a ticket that nobody answers in time.

// The name of the person who looks after a ticket this late.
export function helper(late: number): string {
  if (late < 2) return 'Frida';
  return 'Theo';
}
