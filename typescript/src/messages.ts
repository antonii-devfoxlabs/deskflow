// The messages the desk sends, word for word, one class for each channel.

import * as contacts from './contacts.ts';
import type { Ticket, TicketRow } from './ticket.ts';

const LAST_LINE = 'Deskflow Ltd, 5 Mill Road, Leeds';

// One message, ready for its channel.
export class Message {
  readonly to: string;
  readonly subject: string;
  readonly body: string;
  readonly channel: string;

  constructor(to: string, subject: string, body: string, channel = 'email') {
    this.to = to;
    this.subject = subject;
    this.body = body;
    this.channel = channel;
  }
}

export class OpenedEmail extends Message {
  constructor(ticket: Ticket, to: string) {
    const subject = `Ticket ${ticket.id}: ${ticket.subject}`;
    const { name } = ticket.customer;
    const body = `Hello ${name}, the ${ticket.team} team has your ticket.`;
    super(to, subject, `${body}\n\n${LAST_LINE}`);
  }
}

export class OpenedChat extends Message {
  constructor(ticket: Ticket, to: string) {
    const subject = `Ticket ${ticket.id}: ${ticket.subject}`;
    const { name } = ticket.customer;
    const body = `Hello ${name}, the ${ticket.team} team has your ticket.`;
    super(to, subject, `*${subject}*\n${body}`, 'chat');
  }
}

export class OpenedSms extends Message {
  constructor(ticket: Ticket, to: string) {
    const subject = `Ticket ${ticket.id}: ${ticket.subject}`;
    const { name } = ticket.customer;
    const body = `Hello ${name}, the ${ticket.team} team has your ticket.`;
    const words = `${subject}. ${body}`.slice(0, 160);
    super(to, subject, words, 'sms');
  }
}

export class AssignedEmail extends Message {
  constructor(ticket: Ticket, to: string) {
    const subject = `Ticket ${ticket.id} is yours`;
    let body = ticket.subject;
    if (ticket.priority === 'urgent') {
      const { customer } = ticket;
      body += `\nCustomer: ${customer.name}, ${customer.email}`;
    }
    super(to, subject, `${body}\n\n${LAST_LINE}`);
  }
}

export class AssignedChat extends Message {
  constructor(ticket: Ticket, to: string) {
    const subject = `Ticket ${ticket.id} is yours`;
    let body = ticket.subject;
    if (ticket.priority === 'urgent') {
      const { customer } = ticket;
      body += `\nCustomer: ${customer.name}, ${customer.email}`;
    }
    super(to, subject, `*${subject}*\n${body}`, 'chat');
  }
}

export class AssignedSms extends Message {
  constructor(ticket: Ticket, to: string) {
    const subject = `Ticket ${ticket.id} is yours`;
    let body = ticket.subject;
    if (ticket.priority === 'urgent') {
      const { customer } = ticket;
      body += `\nCustomer: ${customer.name}, ${customer.email}`;
    }
    const words = `${subject}. ${body}`.slice(0, 160);
    super(to, subject, words, 'sms');
  }
}

export class AnsweredEmail extends Message {
  constructor(ticket: Ticket, to: string, text: string) {
    const subject = `Ticket ${ticket.id}: ${ticket.subject}`;
    const body = `${text}\n\n${ticket.assignee}`;
    super(to, subject, `${body}\n\n${LAST_LINE}`);
  }
}

export class AnsweredChat extends Message {
  constructor(ticket: Ticket, to: string, text: string) {
    const subject = `Ticket ${ticket.id}: ${ticket.subject}`;
    const body = `${text}\n\n${ticket.assignee}`;
    super(to, subject, `*${subject}*\n${body}`, 'chat');
  }
}

export class AnsweredSms extends Message {
  constructor(ticket: Ticket, to: string, text: string) {
    const subject = `Ticket ${ticket.id}: ${ticket.subject}`;
    const body = `${text}\n\n${ticket.assignee}`;
    const words = `${subject}. ${body}`;
    super(to, subject, words, 'sms');
  }
}

export class ClosedEmail extends Message {
  constructor(ticket: Ticket, to: string) {
    const subject = `Ticket ${ticket.id} is closed`;
    const body = ticket.subject;
    super(to, subject, `${body}\n\n${LAST_LINE}`);
  }
}

export class ClosedChat extends Message {
  constructor(ticket: Ticket, to: string) {
    const subject = `Ticket ${ticket.id} is closed`;
    const body = ticket.subject;
    super(to, subject, `*${subject}*\n${body}`, 'chat');
  }
}

export class ClosedSms extends Message {
  constructor(ticket: Ticket, to: string) {
    const subject = `Ticket ${ticket.id} is closed`;
    const body = ticket.subject;
    const words = `${subject}. ${body}`.slice(0, 160);
    super(to, subject, words, 'sms');
  }
}

export class RemindedEmail extends Message {
  constructor(tickets: [TicketRow, string][], to: string) {
    const subject = 'Your open tickets';
    const body = tickets
      .map(
        ([ticket, status]) =>
          `Ticket ${ticket.id}: ${ticket.subject}, ${status}`,
      )
      .join('\n');
    super(to, subject, `${body}\n\n${LAST_LINE}`);
  }
}

export class RemindedChat extends Message {
  constructor(tickets: [TicketRow, string][], to: string) {
    const subject = 'Your open tickets';
    const body = tickets
      .map(
        ([ticket, status]) =>
          `Ticket ${ticket.id}: ${ticket.subject}, ${status}`,
      )
      .join('\n');
    super(to, subject, `*${subject}*\n${body}`, 'chat');
  }
}

export class RemindedSms extends Message {
  constructor(tickets: [TicketRow, string][], to: string) {
    const subject = 'Your open tickets';
    const body = tickets
      .map(
        ([ticket, status]) =>
          `Ticket ${ticket.id}: ${ticket.subject}, ${status}`,
      )
      .join('\n');
    const words = `${subject}. ${body}`.slice(0, 160);
    super(to, subject, words, 'sms');
  }
}

export function opened(ticket: Ticket): Message {
  const contact = contacts.find(ticket.customer.email);
  const kinds = { email: OpenedEmail, chat: OpenedChat, sms: OpenedSms };
  return new kinds[contact.channel](ticket, contact.to);
}

// If it is urgent, the agent also reads who the customer is.
export function assigned(ticket: Ticket, to: string): Message {
  const contact = contacts.find(to);
  const kinds = {
    email: AssignedEmail,
    chat: AssignedChat,
    sms: AssignedSms,
  };
  return new kinds[contact.channel](ticket, contact.to);
}

export function answered(ticket: Ticket, text: string): Message {
  const contact = contacts.find(ticket.customer.email);
  const kinds = {
    email: AnsweredEmail,
    chat: AnsweredChat,
    sms: AnsweredSms,
  };
  return new kinds[contact.channel](ticket, contact.to, text);
}

export function closed(ticket: Ticket, to: string): Message {
  const contact = contacts.find(to);
  const kinds = { email: ClosedEmail, chat: ClosedChat, sms: ClosedSms };
  return new kinds[contact.channel](ticket, contact.to);
}

// An agent's open tickets, each one with its status.
export function reminded(
  tickets: [TicketRow, string][],
  to: string,
): Message {
  const contact = contacts.find(to);
  const kinds = {
    email: RemindedEmail,
    chat: RemindedChat,
    sms: RemindedSms,
  };
  return new kinds[contact.channel](tickets, contact.to);
}
