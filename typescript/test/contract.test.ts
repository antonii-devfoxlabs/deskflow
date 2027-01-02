// What the desk relies on, asked of every storage.

import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';

import { Email } from '../src/address.ts';
import { Checklist } from '../src/checklist.ts';
import { SlaDeadline } from '../src/deadline.ts';
import * as desk from '../src/desk.ts';
import { MemoryCustomers, MemoryTickets } from '../src/memory.ts';
import * as storage from '../src/storage.ts';
import type { NewTicket, Ticket } from '../src/ticket.ts';

const database = storage.connect(':memory:');

beforeEach(() => storage.reset(database));

after(() => database.close());

const storages: { name: string; open: () => desk.TicketRepository }[] = [
  { name: 'memory', open: () => new MemoryTickets() },
  { name: 'SQLite', open: () => new storage.SqliteTickets(database) },
];

function draft(priority = 'high'): NewTicket {
  const call = {
    email: 'ada@example.com',
    subject: 'Refund, please',
    category: 'refund',
    priority,
    steps: new Checklist([]),
  };
  return desk.draft(new MemoryCustomers(), call, 1_000, []);
}

// A plain copy of a ticket. The customer is read field by field, because
// a copy of a stand-in would have only the number.
function plain({ customer, ...ticket }: Ticket): Ticket {
  const { id, name, email, plan } = customer;
  return { ...ticket, customer: { id, name, email, plan } };
}

for (const { name, open } of storages) {
  test(`${name}: a ticket comes back as it was kept`, () => {
    const tickets = open();
    const [number] = tickets.add([draft()]);
    const added = { ...draft(), id: number! };
    assert.deepEqual(plain(desk.find(tickets, added.id)), added);
    const changed = {
      ...added,
      subject: 'Refund for order 1042',
      assignee: 'Grace',
      state: 'in progress' as const,
      deadline: new SlaDeadline(1_000, 2_000),
    };
    tickets.save(changed);
    assert.deepEqual(plain(desk.find(tickets, added.id)), changed);
  });

  test(`${name}: only save keeps a change`, () => {
    const tickets = open();
    const [number] = tickets.add([draft()]);
    const ticket = desk.find(tickets, number!);
    const kept = () => desk.find(tickets, number!).subject;
    ticket.subject = 'Refund for order 1042';
    assert.equal(kept(), 'Refund, please');
    tickets.save(ticket);
    ticket.subject = 'Something else';
    assert.equal(kept(), 'Refund for order 1042');
  });

  test(`${name}: the active tickets come most urgent first`, () => {
    const tickets = open();
    const [slow, closed, fast] = tickets.add([
      draft('normal'),
      draft('vip'),
      draft('vip'),
    ]);
    tickets.save({ ...desk.find(tickets, closed!), state: 'closed' });
    assert.deepEqual(
      tickets.active().map((ticket) => [ticket.id, ticket.customer]),
      [
        [fast, 1],
        [slow, 1],
      ],
    );
  });

  test(`${name}: a removed ticket is hidden, its number stays taken`, () => {
    const tickets = open();
    const [mistake, other] = tickets.add([draft(), draft()]);
    tickets.remove(mistake!);
    assert.equal(tickets.get(mistake!), undefined);
    assert.deepEqual(
      tickets.active().map((ticket) => ticket.id),
      [other],
    );
    const [next] = tickets.add([draft()]);
    assert.ok(![mistake, other].includes(next));
  });
}

test('every storage knows the same customers', () => {
  for (const customers of [
    new MemoryCustomers(),
    new storage.SqliteCustomers(database),
  ]) {
    assert.deepEqual(customers.get('ada@example.com'), {
      id: 1,
      name: 'Ada',
      email: new Email('ada@example.com'),
      plan: 'business',
    });
    assert.deepEqual(customers.get('ben@example.com'), {
      id: 2,
      name: 'Ben',
      email: new Email('ben@example.com'),
      plan: 'basic',
    });
    assert.equal(customers.get('nobody@example.com'), undefined);
  }
});

test('every storage adds a customer', () => {
  for (const customers of [
    new MemoryCustomers(),
    new storage.SqliteCustomers(database),
  ]) {
    customers.add('Cleo', new Email('cleo@example.com'));
    assert.deepEqual(customers.get('cleo@example.com'), {
      id: 3,
      name: 'Cleo',
      email: new Email('cleo@example.com'),
      plan: 'basic',
    });
  }
});
