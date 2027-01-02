// The edge: the way of a message, from the desk to its channel.

import { appendFileSync } from 'node:fs';

import { Email } from './address.js';
import * as contacts from './contacts.js';
import { NotSent } from './desk.js';
import { posts } from './vendor/chat.js';
import { outbox } from './vendor/mailer.js';
import { alerts } from './vendor/push.js';
import { texts } from './vendor/sms.js';

/** @import { Contact } from './contacts.js' */
/** @import { Send } from './desk.js' */

/**
 * Make the send that takes the channel each person wants.
 * @param {Record<Contact['channel'], Send>} channels
 * @returns {Send}
 */
export function reach(channels) {
  return (message) => {
    const { channel, to } = contacts.find(message.to);
    const send = channels[channel];
    send({ ...message, to });
  };
}

// How many messages the providers got since the program started.
export function sent() {
  const counts = `email ${outbox.length}, chat ${posts.length}`;
  return `Sent: ${counts}, SMS ${texts.length}, push ${alerts.length}`;
}

// Take a message as a send does, and send it to nobody.
export function pretend() {}

/**
 * Stand in front of a send, and refuse every stopped address.
 * @param {Send} send
 * @param {Email[]} stopped
 * @returns {Send}
 */
export function guarded(send, stopped) {
  return (message) => {
    const to = new Email(message.to);
    if (stopped.some((email) => email.equals(to))) {
      throw new NotSent(`messages to ${message.to} are stopped`);
    }
    send(message);
  };
}

/**
 * Wrap a send, so that every message also gets a line in this file. A
 * refused message gets a line too. The caller still hears the refusal.
 * @param {Send} send
 * @param {string} path
 * @returns {Send}
 */
export function logged(send, path) {
  const write = (line) => appendFileSync(path, `${line}\n`);
  return (message) => {
    const line = `${message.to}: ${message.subject}`;
    try {
      send(message);
    } catch (error) {
      if (error instanceof NotSent) {
        write(`${line} (not sent)`);
      }
      throw error;
    }
    write(line);
  };
}
