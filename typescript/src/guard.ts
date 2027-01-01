// A stand-in for any object, which hands on only the open names.

// The program asked for a name that is not on the list.
export class NotOpen extends Error {
  override name = 'NotOpen';
}

// Stands in front of an object. The list says what is open. A method goes
// out tied to the real object, because only this one has the private
// fields.
export function guard<T extends object>(
  real: T,
  names: readonly (keyof T)[],
): T {
  const open: readonly PropertyKey[] = names;
  return new Proxy(real, {
    get(target, name) {
      if (!open.includes(name)) {
        throw new NotOpen(`${String(name)} is not open here`);
      }
      const value = target[name as keyof T];
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}
