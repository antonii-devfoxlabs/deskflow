// The support desk: a ticket, from the first message to the last.

import { Email } from './address.js';
import { Checklist } from './checklist.js';
import { GuardedCustomer } from './customer.js';
import { Hours, SlaDeadline } from './deadline.js';
import { DeskError } from './errors.js';
import * as messages from './messages.js';
import { TicketId } from './number.js';
import * as people from './people.js';
import * as rules from './rules.js';
import { move, State } from './state.js';
import * as teams from './teams.js';
import { count } from './ways.js';

/**
 * @import { Message } from './messages.js'
 */

/**
 * The whole program shares this list, so nobody may change it. Whoever
 * needs another list makes a copy.
 * @type {ReadonlyMap<string, string>}
 */
export const AGENTS = new Map(
  [people.GRACE, people.OMAR, people.MIA].map((agent) => [
    agent.name,
    agent.email,
  ]),
);

/**
 * Send hands one message over for delivery. If it comes back without an
 * error, the message is on its way. If the message is refused, it throws
 * NotSent.
 * @callback Send
 * @param {Message} message
 * @returns {void}
 */

/**
 * Clock answers with the time at this moment, in seconds since 1970.
 * @callback Clock
 * @returns {number}
 */

/**
 * All the tickets of the desk, as if they were in a list. The code
 * that uses it does not know where the tickets are kept.
 * @typedef {object} TicketRepository
 * @property {(number: number) => object | undefined} get
 *   One ticket with the customer who sent it, or undefined. It is a
 *   copy: a change counts only after save. The customer may be loaded at
 *   the first look, so look while the storage is open.
 * @property {() => object[]} active
 *   The tickets the desk still works on, the most urgent first. In this
 *   list, a ticket has only the number of its customer.
 * @property {(drafts: object[]) => number[]} add
 *   Add every new ticket or none, and return their numbers.
 * @property {(ticket: object) => void} save
 *   Keep a ticket that came from get, as it is now.
 * @property {(number: number) => void} remove
 *   Hide a ticket from get and active; it is not deleted. Its number
 *   stays taken.
 */

/**
 * All the customers of the desk.
 * @typedef {object} CustomerRepository
 * @property {(email: string) => object | undefined} get
 *   The customer with this address, or undefined.
 * @property {(name: string, email: Email) => void} add
 *   Add a customer on the basic plan. The address must be new.
 */

// A message was refused, so it is not on its way.
export class NotSent extends Error {
  name = 'NotSent';
}

// The steps of a ticket, with the parts that they share. A step reads the
// customer before it saves. Then a customer who cannot be loaded stops the
// step while nothing is changed.
export class Desk {
  #tickets;
  #customers;
  #send;
  #clock;

  /**
   * @param {TicketRepository} tickets
   * @param {CustomerRepository} customers
   * @param {Send} send
   * @param {Clock} clock
   */
  constructor(tickets, customers, send, clock) {
    this.#tickets = tickets;
    this.#customers = customers;
    this.#send = send;
    this.#clock = clock;
  }

  // Put a new customer on the list.
  signup(name, email) {
    if (this.#customers.get(email.text) !== undefined) {
      throw new DeskError(`${email.text} is on the list already`);
    }
    this.#customers.add(name, email);
  }

  // Open a ticket for a customer, and return its number.
  submit(email, subject, category, priority) {
    const steps = new Checklist([]);
    const call = { email, subject, category, priority, steps };
    const [number] = this.enter([call]);
    return number;
  }

  // Open a ticket for every call on a list, or for none of them.
  enter(calls) {
    const now = this.#clock();
    const taken = this.#tickets.active().map((row) => row.team);
    const drafts = [];
    for (const call of calls) {
      const ticket = draft(this.#customers, call, now, taken);
      taken.push(ticket.team);
      drafts.push(ticket);
    }
    const numbers = this.#tickets.add(drafts);
    for (const number of numbers) {
      this.#send(messages.opened(find(this.#tickets, number)));
    }
    return numbers;
  }

  // Give a ticket to an agent, who starts work on it. If it is urgent,
  // the customer reads at once who works on it.
  assign(number, agent) {
    const address = AGENTS.get(agent);
    if (address === undefined) {
      throw new DeskError(`no agent is called ${agent}`);
    }
    const ticket = find(this.#tickets, number);
    const changed = move(ticket, 'assign', { assignee: agent });
    const message = messages.assigned(ticket, address);
    this.#tickets.save(changed);
    if (ticket.priority === 'urgent') {
      this.#send(messages.taken(ticket, agent));
    }
    this.#send(message);
  }

  // Give each ticket that nobody has to an agent who is at work.
  distribute(away, way) {
    const atWork = new Map(AGENTS);
    for (const agent of away) {
      if (!atWork.has(agent)) {
        throw new DeskError(`no agent is called ${agent}`);
      }
      atWork.delete(agent);
    }
    if (atWork.size === 0) return [];
    const active = this.#tickets.active();
    const loads = count(active, atWork.keys());
    const given = [];
    for (const row of active) {
      if (row.assignee === null) {
        const agent = way(loads, given.length);
        this.assign(row.id, agent);
        given.push([row.id, agent]);
        loads.set(agent, loads.get(agent) + 1);
      }
    }
    return given;
  }

  // Give the desk more time to answer a ticket.
  postpone(ticket, hours) {
    const found = find(this.#tickets, ticket.number);
    const deadline = found.deadline.later(hours);
    this.#tickets.save({ ...move(found, 'postpone'), deadline });
  }

  // Give every open ticket more time; return how many there are.
  postponeAll(hours) {
    const active = this.#tickets.active();
    for (const { id } of active) {
      this.postpone(new TicketId(id), hours);
    }
    return active.length;
  }

  // Send the agent's answer; the desk now waits for the customer.
  reply(number, text) {
    const ticket = find(this.#tickets, number);
    const changed = move(ticket, 'reply');
    const message = messages.answered(ticket, text);
    this.#tickets.save(changed);
    this.#send(message);
  }

  // A customer writes back, and somebody at the desk reads it.
  receive(number, text) {
    const ticket = find(this.#tickets, number);
    const changed = move(ticket, 'receive');
    // Nobody has an open ticket yet, so every agent reads the message.
    let readers = [...AGENTS.values()];
    if (changed.assignee !== null) {
      readers = [AGENTS.get(changed.assignee)];
    }
    const notes = readers.map((to) => messages.wrote(ticket, text, to));
    this.#tickets.save(changed);
    for (const note of notes) {
      this.#send(note);
    }
  }

  // The agent waits for another company, such as the bank.
  hold(number, company) {
    const ticket = find(this.#tickets, number);
    this.#tickets.save(move(ticket, 'hold', { company }));
  }

  // Close a ticket, and tell everyone who worked on it.
  close(number) {
    const ticket = find(this.#tickets, number);
    const changed = move(ticket, 'close');
    const recipients = [ticket.customer.email.text];
    if (ticket.assignee !== null) {
      recipients.push(AGENTS.get(ticket.assignee));
    }
    this.#tickets.save(changed);
    for (const recipient of recipients) {
      this.#send(messages.closed(ticket, recipient));
    }
  }

  /**
   * Close every ticket on a list, and each one only once.
   * @param {TicketId[]} tickets
   * @returns {TicketId[]}
   */
  closeAll(tickets) {
    const done = [];
    for (const ticket of tickets) {
      if (!done.some((other) => other.equals(ticket))) {
        this.close(ticket.number);
        done.push(ticket);
      }
    }
    return done;
  }

  // Open a closed ticket again; this agent works on it now.
  reopen(number, agent) {
    if (!AGENTS.has(agent)) {
      throw new DeskError(`no agent is called ${agent}`);
    }
    const ticket = find(this.#tickets, number);
    const changed = move(ticket, 'reopen', { assignee: agent });
    const message = messages.taken(ticket, agent);
    this.#tickets.save(changed);
    this.#send(message);
  }

  // Give a customer money back, or ask who may say yes to it. Return the
  // name of the person who decides.
  refund(number, euros, asks) {
    const person = people.PEOPLE.get(asks);
    if (person === undefined) {
      throw new DeskError(`nobody at the desk is called ${asks}`);
    }
    if (!Number.isInteger(euros) || euros < 1) {
      throw new DeskError('money back starts at 1 euro');
    }
    const ticket = find(this.#tickets, number);
    const boss = person.decides(euros);
    if (boss === person) {
      this.#send(messages.refunded(ticket, euros));
    } else {
      this.#send(messages.asked(ticket, euros, asks, boss.email));
    }
    return boss.name;
  }

  // Tell somebody who can decide more about each late ticket.
  escalate() {
    const now = this.#clock();
    const told = [];
    for (const row of this.#tickets.active()) {
      if (rules.late(row, now)) {
        // A ticket that nobody has starts with Frida.
        const agent = people.PEOPLE.get(row.assignee ?? 'Frida');
        const boss = agent.helps(row.deadline.over(now));
        this.#send(messages.overdue(row, boss.email));
        told.push([row.id, boss.name]);
      }
    }
    return told;
  }

  // Remove a ticket that was opened by mistake; nobody is told.
  remove(number) {
    find(this.#tickets, number);
    this.#tickets.remove(number);
  }
}

// A new ticket, opened now; only its number is still missing.
export function draft(customers, call, now, taken) {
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
    team: teams.route(facts, taken),
    assignee: null,
    state: State.OPEN,
    reopened: 0,
    deadline: SlaDeadline.first(now, new Hours(rules.hours(facts))),
  };
}

// A ticket, with the customer who sent it.
export function find(tickets, number) {
  const ticket = tickets.get(number);
  if (ticket === undefined) {
    throw new DeskError(`there is no ticket ${number}`);
  }
  return ticket;
}

// A ticket for one agent: a guard stands before its customer.
export function findFor(tickets, number, agent) {
  const ticket = find(tickets, number);
  const allowed = rules.maySee(ticket, agent);
  const customer = new GuardedCustomer(ticket.customer, allowed);
  return { ...ticket, customer };
}
