// The shapes of a ticket and of the customer who sent it.

// What a customer asks for, before it is a ticket.
export type Call = {
  email: string;
  subject: string;
  category: string;
  priority: string;
};

export type Customer = {
  id: number;
  name: string;
  email: string;
  plan: string;
};

export type TicketRow = {
  id: number;
  customer: number;
  subject: string;
  category: string;
  priority: string;
  team: string;
  assignee: string | null;
  started: number;
  waiting: number;
  closed: number;
  removed: number;
  opened: number;
  due: number;
};

export type Ticket = Omit<TicketRow, 'customer'> & { customer: Customer };
