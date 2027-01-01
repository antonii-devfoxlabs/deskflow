// A stand-in for any object, which hands on only the open names.

// The program asked for a name that is not on the list.
export class NotOpen extends Error {
  name = 'NotOpen';
}

// Stands in front of an object. The list says what is open. A method goes
// out tied to the real object, because only this one has the private
// fields.
export function guard(real, names) {
  return new Proxy(real, {
    get(target, name) {
      if (!names.includes(name)) {
        throw new NotOpen(`${String(name)} is not open here`);
      }
      const value = target[name];
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}
