// The channels: each one hands a message to its own provider.

import { NotSent } from './desk.js';
import { Unknown } from './vendor/chat.js';
import { Refused } from './vendor/mailer.js';
import { Dropped } from './vendor/push.js';
import { LIMIT, Rejected } from './vendor/sms.js';

/** @import { Send } from './desk.js' */
/** @import { Chat } from './vendor/chat.js' */
/** @import { Mailer } from './vendor/mailer.js' */
/** @import { Push } from './vendor/push.js' */
/** @import { Sms } from './vendor/sms.js' */

const DESK_EMAIL = 'desk@example.com';
const LAST_LINE = 'Deskflow Ltd, 5 Mill Road, Leeds';

/**
 * An email has a subject, and ends with the company's address.
 * @param {Mailer} mailer
 * @returns {Send}
 */
export function email(mailer) {
  return (message) => {
    const urgent = message.sound === 'siren';
    try {
      mailer.send({
        from: DESK_EMAIL,
        to: [message.to],
        subject: urgent ? `URGENT: ${message.subject}` : message.subject,
        text: `${message.body}\n\n${LAST_LINE}`,
      });
    } catch (error) {
      if (error instanceof Refused) {
        throw new NotSent(error.message, { cause: error });
      }
      throw error;
    }
  };
}

/**
 * A post has no subject, so its first line is bold.
 * @param {Chat} provider
 * @returns {Send}
 */
export function chat(provider) {
  return (message) => {
    const text = `*${message.subject}*\n${message.body}`;
    try {
      provider.post(message.to, text);
    } catch (error) {
      if (error instanceof Unknown) {
        throw new NotSent(error.message, { cause: error });
      }
      throw error;
    }
  };
}

/**
 * A long text goes out in parts, and no word is lost.
 * @param {Sms} provider
 * @returns {Send}
 */
export function sms(provider) {
  return (message) => {
    const words = `Deskflow: ${message.subject}. ${message.body}`;
    try {
      for (const part of parts(words)) {
        provider.text(message.to, part);
      }
    } catch (error) {
      if (error instanceof Rejected) {
        throw new NotSent(error.message, { cause: error });
      }
      throw error;
    }
  };
}

// Cut a text at its spaces, into parts that fit into one SMS.
function parts(words) {
  const found = [];
  let rest = words.trimEnd();
  while (rest.length > LIMIT) {
    const space = rest.lastIndexOf(' ', LIMIT);
    const end = space > 0 ? space : LIMIT;
    found.push(rest.slice(0, end));
    rest = rest.slice(end).trimStart();
  }
  return [...found, rest];
}

/**
 * An alert pops up on the phone, and it can make a sound.
 * @param {Push} provider
 * @returns {Send}
 */
export function push(provider) {
  return (message) => {
    try {
      provider.alert({
        device: message.to,
        title: message.subject,
        text: message.body,
        sound: message.sound ?? 'none',
      });
    } catch (error) {
      if (error instanceof Dropped) {
        throw new NotSent(error.message, { cause: error });
      }
      throw error;
    }
  };
}
