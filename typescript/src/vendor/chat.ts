// The chat provider's SDK. No post leaves: see the list posts.

export type Post = { name: string; text: string };

// Every post the provider was handed, by any Chat, oldest first.
export const posts: Post[] = [];

// Nobody in the chat has this name.
export class Unknown extends Error {
  override name = 'Unknown';
}

export class Chat {
  readonly account: string;

  constructor(account: string) {
    this.account = account;
  }

  post(name: string, text: string): void {
    if (!name.startsWith('@')) {
      throw new Unknown(`${name} is not a name in the chat`);
    }
    posts.push({ name, text });
  }
}
