// The error of the desk, for every file that has to refuse something.

// The desk cannot do what it was asked.
export class DeskError extends Error {
  override name = 'DeskError';
}
