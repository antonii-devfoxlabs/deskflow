// The push provider's SDK, version 2. No alert leaves: see the list.

// What a phone can play. The loud one rings, even at night.
const SOUNDS = ['none', 'critical'];

// Every alert the provider was handed, by any Push, oldest first.
export const alerts = [];

// The provider does not deliver this alert.
export class Dropped extends Error {
  name = 'Dropped';
}

export class Push {
  constructor(account) {
    this.account = account;
  }

  alert({ device, title, text, sound }) {
    if (!device.startsWith('phone-')) {
      throw new Dropped(`${device} is not a device`);
    }
    if (!SOUNDS.includes(sound)) {
      throw new Dropped(`${sound} is not a sound`);
    }
    alerts.push({ device, title, text, sound });
  }
}
