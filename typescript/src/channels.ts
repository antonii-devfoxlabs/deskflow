// The channels: each one hands a message to its own provider.

import { NotSent, type Send } from './desk.ts';
import { type Chat, Unknown } from './vendor/chat.ts';
import { type Mailer, Refused } from './vendor/mailer.ts';
import { Dropped, type Push } from './vendor/push.ts';
import { LIMIT, Rejected, type Sms } from './vendor/sms.ts';

const DESK_EMAIL = 'desk@example.com';
const LAST_LINE = 'Deskflow Ltd, 5 Mill Road, Leeds';

// An email has a subject, and ends with the company's address.
export function email(mailer: Mailer): Send {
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

// A post has no subject, so its first line is bold.
export function chat(provider: Chat): Send {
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

// A long text goes out in parts, and no word is lost.
export function sms(provider: Sms): Send {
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
function parts(words: string): string[] {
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

// An alert pops up on the phone, and it can make a sound.
export function push(provider: Push): Send {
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
