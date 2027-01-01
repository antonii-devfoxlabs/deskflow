// The push provider's SDK, version 2. No alert leaves: see the list.

// What a phone can play. The loud one rings, even at night.
const SOUNDS = ['none', 'critical'];

export type Alert = {
  device: string;
  title: string;
  text: string;
  sound: string;
};

// Every alert the provider was handed, by any Push, oldest first.
export const alerts: Alert[] = [];

// The provider does not deliver this alert.
export class Dropped extends Error {
  override name = 'Dropped';
}

export class Push {
  readonly account: string;

  constructor(account: string) {
    this.account = account;
  }

  alert({ device, title, text, sound }: Alert): void {
    if (!device.startsWith('phone-')) {
      throw new Dropped(`${device} is not a device`);
    }
    if (!SOUNDS.includes(sound)) {
      throw new Dropped(`${sound} is not a sound`);
    }
    alerts.push({ device, title, text, sound });
  }
}
