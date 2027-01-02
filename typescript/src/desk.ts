// The support desk: a ticket, from the first message to the last.

import { Email } from './address.ts';
import { Checklist } from './checklist.ts';
import { GuardedCustomer } from './customer.ts';
import { Hours, SlaDeadline } from './deadline.ts';
import * as messages from './messages.ts';
import { TicketId } from './number.ts';
import * as rules from './rules.ts';
import type { State } from './state.ts';
import type {
  Call,
  Customer,
  NewTicket,
  Ticket,
  TicketRow,
} from './ticket.ts';

// The whole program shares this list, so nobody may change it. Whoever
// needs another list makes a copy.
export const AGENTS: ReadonlyMap<string, string> = new Map([
  ['Grace', 'grace@example.com'],
  ['Omar', 'omar@example.com'],
  ['Mia', 'mia@example.com'],
]);

// Send hands one message over for delivery. If it comes back without an
// error, the message is on its way. If the message is refused, it throws
// NotSent.
export type Send = (message: messages.Message) => void;

// Clock answers with the time at this moment, in seconds since 1970.
export type Clock = () => number;

// All the tickets of the desk, as if they were in a list. The code
// that uses it does not know where the tickets are kept.
export interface TicketRepository {
  // One ticket with the customer who sent it, or undefined. It is a
  // copy: a change counts only after save. The customer may be loaded at
  // the first look, so look while the storage is open.
  get(number: number): Ticket | undefined;
  // The tickets the desk still works on, the most urgent first. In this
  // list, a ticket has only the number of its customer.
  active(): TicketRow[];
  // Add every new ticket or none, and return their numbers.
  add(drafts: NewTicket[]): number[];
  // Keep a ticket that came from get, as it is now.
  save(ticket: Ticket): void;
  // Hide a ticket from get and active; it is not deleted. Its number
  // stays taken.
  remove(number: number): void;
}

// All the customers of the desk.
export interface CustomerRepository {
  // The customer with this address, or undefined.
  get(email: string): Customer | undefined;
  // Add a customer on the basic plan. The address must be new.
  add(name: string, email: Email): void;
}

// The desk cannot do what it was asked.
export class DeskError extends Error {
  override name = 'DeskError';
}

// A message was refused, so it is not on its way.
export class NotSent extends Error {
  override name = 'NotSent';
}

// The steps of a ticket, with the parts that they share. A step reads the
// customer before it saves. Then a customer who cannot be loaded stops the
// step while nothing is changed.
export class Desk {
  readonly #tickets: TicketRepository;
  readonly #customers: CustomerRepository;
  readonly #send: Send;
  readonly #clock: Clock;

  constructor(
    tickets: TicketRepository,
    customers: CustomerRepository,
    send: Send,
    clock: Clock,
  ) {
    this.#tickets = tickets;
    this.#customers = customers;
    this.#send = send;
    this.#clock = clock;
  }

  // Put a new customer on the list.
  signup(name: string, email: Email): void {
    if (this.#customers.get(email.text) !== undefined) {
      throw new DeskError(`${email.text} is on the list already`);
    }
    this.#customers.add(name, email);
  }

  // Open a ticket for a customer, and return its number.
  submit(
    email: string,
    subject: string,
    category: string,
    priority: string,
  ): number {
    const steps = new Checklist([]);
    const call = { email, subject, category, priority, steps };
    const [number] = this.enter([call]);
    return number!;
  }

  // Open a ticket for every call on a list, or for none of them.
  enter(calls: Call[]): number[] {
    const now = this.#clock();
    const drafts = calls.map((call) => draft(this.#customers, call, now));
    const numbers = this.#tickets.add(drafts);
    for (const number of numbers) {
      this.#send(messages.opened(find(this.#tickets, number)));
    }
    return numbers;
  }

  // Give a ticket to an agent, who starts work on it. If it is urgent,
  // the customer reads at once who works on it.
  assign(number: number, agent: string): void {
    const address = AGENTS.get(agent);
    if (address === undefined) {
      throw new DeskError(`no agent is called ${agent}`);
    }
    const ticket = find(this.#tickets, number);
    mustBe(ticket, 'open', 'in progress', 'waiting');
    const message = messages.assigned(ticket, address);
    this.#tickets.save({ ...ticket, assignee: agent, state: 'in progress' });
    if (ticket.priority === 'urgent') {
      this.#send(messages.taken(ticket, agent));
    }
    this.#send(message);
  }

  // Give each ticket that nobody has to an agent who is at work.
  distribute(away: string[]): [number, string][] {
    const atWork = new Map(AGENTS);
    for (const agent of away) {
      if (!atWork.has(agent)) {
        throw new DeskError(`no agent is called ${agent}`);
      }
      atWork.delete(agent);
    }
    const agents = [...atWork.keys()];
    if (agents.length === 0) return [];
    const active = this.#tickets.active();
    const free = active.filter((ticket) => ticket.assignee === null);
    const given: [number, string][] = free.map((ticket, index) => [
      ticket.id,
      agents[index % agents.length]!,
    ]);
    for (const [number, agent] of given) {
      this.assign(number, agent);
    }
    return given;
  }

  // Give the desk more time to answer a ticket.
  postpone(ticket: TicketId, hours: Hours): void {
    const found = find(this.#tickets, ticket.number);
    const deadline = found.deadline.later(hours);
    this.#tickets.save({ ...found, deadline });
  }

  // Give every open ticket more time; return how many there are.
  postponeAll(hours: Hours): number {
    const active = this.#tickets.active();
    for (const { id } of active) {
      this.postpone(new TicketId(id), hours);
    }
    return active.length;
  }

  // Send the agent's answer; the desk now waits for the customer.
  reply(number: number, text: string): void {
    const ticket = find(this.#tickets, number);
    mustBe(ticket, 'in progress', 'waiting');
    const message = messages.answered(ticket, text);
    this.#tickets.save({ ...ticket, state: 'waiting' });
    this.#send(message);
  }

  // A customer writes back, and somebody at the desk reads it.
  receive(number: number, text: string): void {
    const ticket = find(this.#tickets, number);
    let changed = ticket;
    if (ticket.state === 'waiting') {
      changed = { ...ticket, state: 'in progress' };
    } else if (ticket.state === 'closed') {
      changed = {
        ...ticket,
        assignee: null,
        state: 'open',
        reopened: 1,
      };
    }
    // Nobody has an open ticket yet, so every agent reads the message.
    let readers = [...AGENTS.values()];
    if (changed.assignee !== null) {
      readers = [AGENTS.get(changed.assignee)!];
    }
    const notes = readers.map((to) => messages.wrote(ticket, text, to));
    this.#tickets.save(changed);
    for (const note of notes) {
      this.#send(note);
    }
  }

  // Close a ticket, and tell everyone who worked on it.
  close(number: number): void {
    const ticket = find(this.#tickets, number);
    mustBe(ticket, 'open', 'in progress', 'waiting');
    const recipients = [ticket.customer.email.text];
    if (ticket.assignee !== null) {
      recipients.push(AGENTS.get(ticket.assignee)!);
    }
    this.#tickets.save({ ...ticket, state: 'closed' });
    for (const recipient of recipients) {
      this.#send(messages.closed(ticket, recipient));
    }
  }

  // Close every ticket on a list, and each one only once.
  closeAll(tickets: TicketId[]): TicketId[] {
    const done: TicketId[] = [];
    for (const ticket of tickets) {
      if (!done.some((other) => other.equals(ticket))) {
        this.close(ticket.number);
        done.push(ticket);
      }
    }
    return done;
  }

  // Open a closed ticket again; this agent works on it now.
  reopen(number: number, agent: string): void {
    if (!AGENTS.has(agent)) {
      throw new DeskError(`no agent is called ${agent}`);
    }
    const ticket = find(this.#tickets, number);
    mustBe(ticket, 'closed');
    const message = messages.taken(ticket, agent);
    this.#tickets.save({
      ...ticket,
      assignee: agent,
      state: 'in progress',
      reopened: 1,
    });
    this.#send(message);
  }

  // Remove a ticket that was opened by mistake; nobody is told.
  remove(number: number): void {
    find(this.#tickets, number);
    this.#tickets.remove(number);
  }
}

// A new ticket, opened now; only its number is still missing.
export function draft(
  customers: CustomerRepository,
  call: Call,
  now: number,
): NewTicket {
  const { subject, category, priority } = call;
  const email = new Email(call.email);
  const customer = customers.get(email.text);
  if (customer === undefined) {
    throw new DeskError(`no customer has the address ${email.text}`);
  }
  if (!rules.PRIORITIES.includes(priority)) {
    const words = rules.PRIORITIES.join(', ');
    throw new DeskError(`${priority} is not one of ${words}`);
  }
  const facts = { category, priority, plan: customer.plan };
  return {
    customer,
    subject,
    category,
    priority,
    team: rules.route(category, priority),
    assignee: null,
    state: 'open',
    reopened: 0,
    deadline: SlaDeadline.first(now, new Hours(rules.hours(facts))),
  };
}

// A ticket, with the customer who sent it.
export function find(tickets: TicketRepository, number: number): Ticket {
  const ticket = tickets.get(number);
  if (ticket === undefined) {
    throw new DeskError(`there is no ticket ${number}`);
  }
  return ticket;
}

// Refuse a step that the state of the ticket does not allow.
export function mustBe(ticket: Ticket, ...states: State[]): void {
  if (!states.includes(ticket.state)) {
    const status = rules.status(ticket);
    throw new DeskError(`ticket ${ticket.id} is ${status}`);
  }
}

// A ticket for one agent: a guard stands before its customer.
export function findFor(
  tickets: TicketRepository,
  number: number,
  agent: string,
): Ticket {
  const ticket = find(tickets, number);
  const allowed = rules.maySee(ticket, agent);
  const customer = new GuardedCustomer(ticket.customer, allowed);
  return { ...ticket, customer };
}
