// The shapes of a ticket and of the customer who sent it.

import type { Email } from './address.ts';
import type { Checklist } from './checklist.ts';
import type { SlaDeadline } from './deadline.ts';
import type { Shape } from './state.ts';

// What a customer asks for, before it is a ticket.
export type Call = {
  readonly email: string;
  readonly subject: string;
  readonly category: string;
  readonly priority: string;
  readonly steps: Checklist;
};

export type Customer = {
  readonly id: number;
  readonly name: string;
  readonly email: Email;
  readonly plan: string;
};

// The fields that every ticket has, in every state.
type Common = {
  subject: string;
  category: string;
  priority: string;
  team: string;
  reopened: number;
  deadline: SlaDeadline;
};

// A ticket that is not in the collection yet, so it has no number.
export type NewTicket = Common & { customer: Customer } & Shape;

export type Ticket = NewTicket & { id: number };

// A ticket in a list: its customer is only a number.
export type TicketRow = Common & { id: number; customer: number } & Shape;
