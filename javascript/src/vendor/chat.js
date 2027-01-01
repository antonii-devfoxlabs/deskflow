// The chat provider's SDK. No post leaves: see the list posts.

// Every post the provider was handed, by any Chat, oldest first.
export const posts = [];

// Nobody in the chat has this name.
export class Unknown extends Error {
  name = 'Unknown';
}

export class Chat {
  constructor(account) {
    this.account = account;
  }

  post(name, text) {
    if (!name.startsWith('@')) {
      throw new Unknown(`${name} is not a name in the chat`);
    }
    posts.push({ name, text });
  }
}
