// The shapes of a ticket and of the customer who sent it.

import type { Email } from './address.ts';
import type { Checklist } from './checklist.ts';
import type { SlaDeadline } from './deadline.ts';
import type { State } from './state.ts';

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

// A ticket in a list: its customer is only a number.
export type TicketRow = {
  id: number;
  customer: number;
  subject: string;
  category: string;
  priority: string;
  team: string;
  assignee: string | null;
  company?: string | null; // whom a ticket on hold waits for
  state: State;
  reopened: number;
  deadline: SlaDeadline;
};

export type Ticket = Omit<TicketRow, 'customer'> & { customer: Customer };

// A ticket that is not in the collection yet, so it has no number.
export type NewTicket = Omit<Ticket, 'id'>;
