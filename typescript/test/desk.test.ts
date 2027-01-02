// The desk, tested without a database.

import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { Email } from '../src/address.ts';
import { Checklist } from '../src/checklist.ts';
import { Hours } from '../src/deadline.ts';
import { AGENTS, Desk, find, findFor } from '../src/desk.ts';
import { FakeMail, MemoryCustomers, MemoryTickets } from '../src/memory.ts';
import { TicketId } from '../src/number.ts';
import * as rules from '../src/rules.ts';
import * as screens from '../src/screens.ts';
import type { Call } from '../src/ticket.ts';
import { FakeClock } from './fakes.ts';

let tickets: MemoryTickets;
let mail: FakeMail;
let clock: FakeClock;
let desk: Desk;

beforeEach(() => {
  tickets = new MemoryTickets();
  mail = new FakeMail();
  clock = new FakeClock();
  desk = new Desk(tickets, new MemoryCustomers(), mail.send, clock.read);
});

function refund(desk: Desk): number {
  return desk.submit('ada@example.com', 'Refund, please', 'refund', 'high');
}

test('a new ticket is open and its customer gets a message', () => {
  const number = refund(desk);
  assert.equal(rules.status(find(tickets, number)), 'open');
  assert.deepEqual(
    mail.sent.map((each) => [each.to, each.subject]),
    [['ada@example.com', 'Ticket 1: Refund, please']],
  );
});

test('an unknown address cannot open a ticket', () => {
  assert.throws(
    () => desk.submit('nobody@example.com', 'Hello', 'login', 'low'),
    /nobody@example\.com/,
  );
  assert.deepEqual(mail.sent, []);
});

test('a new customer can open a ticket', () => {
  desk.signup('Cleo', new Email('cleo@example.com'));
  desk.submit('cleo@example.com', 'Hello', 'login', 'low');
  assert.equal(mail.sent.at(-1)?.to, 'cleo@example.com');
});

test('a list of calls fills a team one by one', () => {
  const call: Call = {
    email: 'ada@example.com',
    subject: 'Hello',
    category: 'refund',
    priority: 'low',
    steps: new Checklist([]),
  };
  const numbers = desk.enter([call, call, call, call]);
  assert.deepEqual(
    numbers.map((number) => find(tickets, number).team),
    ['Billing', 'Billing', 'Billing', 'General'],
  );
});

test('a closed ticket makes room in its team', () => {
  const [first] = [refund(desk), refund(desk), refund(desk)];
  assert.equal(find(tickets, refund(desk)).team, 'General');
  desk.close(first);
  assert.equal(find(tickets, refund(desk)).team, 'Billing');
});

test('a capital letter still finds the customer', () => {
  desk.submit('Ada@Example.com', 'Hello', 'login', 'low');
  assert.equal(mail.sent.at(-1)!.to, 'ada@example.com');
});

test('an address is on the list only once', () => {
  assert.throws(
    () => desk.signup('Another Ada', new Email('ada@example.com')),
    /ada@example\.com/,
  );
  assert.throws(
    () => desk.signup('Another Ada', new Email('Ada@Example.com')),
    /ada@example\.com/,
  );
});

test('a ticket gets the hours that it was given', () => {
  const number = refund(desk);
  const before = find(tickets, number).deadline.due;
  desk.postpone(new TicketId(number), new Hours(3));
  assert.equal(find(tickets, number).deadline.due, before + 3 * 3_600);
});

test('every open ticket gets more time', () => {
  const [first, second] = [refund(desk), refund(desk)];
  const before = find(tickets, first).deadline.due;
  assert.equal(desk.postponeAll(new Hours(2)), 2);
  for (const number of [first, second]) {
    assert.equal(find(tickets, number).deadline.due, before + 2 * 3_600);
  }
});

test('a misspelt priority is refused', () => {
  assert.throws(
    () => desk.submit('ada@example.com', 'It is down', 'crash', 'urgnt'),
    /urgnt is not one of/,
  );
  assert.deepEqual(tickets.active(), []);
  assert.deepEqual(mail.sent, []);
});

test('a missing ticket is refused', () => {
  assert.throws(() => find(tickets, 7), /no ticket 7/);
  assert.throws(() => desk.assign(7, 'Grace'), /no ticket 7/);
});

test('an assigned ticket is in progress', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  assert.equal(rules.status(find(tickets, number)), 'in progress');
  assert.equal(mail.sent.at(-1)?.to, 'grace@example.com');
});

test('only an agent can take a ticket', () => {
  const number = refund(desk);
  assert.throws(() => desk.assign(number, 'Zoe'), /Zoe/);
});

test('a reply waits for the customer', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  desk.reply(number, 'It is on its way.');
  assert.equal(
    rules.status(find(tickets, number)),
    'waiting for the customer',
  );
  assert.equal(mail.sent.at(-1)?.to, 'ada@example.com');
  assert.equal(mail.sent.at(-1)?.body, 'It is on its way.\n\nGrace');
});

test('a ticket nobody has cannot be answered', () => {
  const number = refund(desk);
  assert.throws(
    () => desk.reply(number, 'It is on its way.'),
    /ticket 1 is open/,
  );
});

test('closing tells the customer and the agent', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  mail.sent.length = 0;
  desk.close(number);
  assert.equal(rules.status(find(tickets, number)), 'closed');
  assert.deepEqual(
    mail.sent.map((message) => message.to),
    ['ada@example.com', 'grace@example.com'],
  );
});

test('every agent reads about a ticket nobody has', () => {
  const number = refund(desk);
  mail.sent.length = 0;
  desk.receive(number, 'It was order 1042.');
  assert.equal(rules.status(find(tickets, number)), 'open');
  assert.deepEqual(
    mail.sent.map((message) => message.to),
    [...AGENTS.values()],
  );
});

test('only the agent of a ticket reads about it', () => {
  const number = refund(desk);
  desk.assign(number, 'Omar');
  mail.sent.length = 0;
  desk.receive(number, 'It was order 1042.');
  assert.equal(rules.status(find(tickets, number)), 'in progress');
  assert.equal(mail.sent.length, 1);
  const [message] = mail.sent;
  assert.equal(message!.to, 'omar@example.com');
  assert.equal(message!.subject, 'Ticket 1: Ada writes');
  assert.equal(message!.body, 'It was order 1042.');
});

test('a ticket that waits goes on when the customer writes', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  desk.reply(number, 'It is on its way.');
  desk.receive(number, 'I have no money yet.');
  assert.equal(rules.status(find(tickets, number)), 'in progress');
  assert.equal(mail.sent.at(-1)!.to, 'grace@example.com');
});

test('a closed ticket is open again when the customer writes', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  desk.close(number);
  mail.sent.length = 0;
  desk.receive(number, 'I have no money yet.');
  const lines = screens.page(find(tickets, number)).split('\n');
  assert.deepEqual(lines.slice(2), [
    '  agent     nobody yet',
    '  answer    within 4 h',
    '  status    open',
    '  reopened  yes',
    '  you can   assign, postpone, receive, close',
  ]);
  assert.equal(mail.sent.length, AGENTS.size);
});

test('a ticket that is twice on the list is closed once', () => {
  const number = refund(desk);
  mail.sent.length = 0;
  desk.closeAll([new TicketId(number), new TicketId(number)]);
  assert.equal(mail.sent.length, 1);
});

test('a closed ticket can be opened again', () => {
  const number = refund(desk);
  desk.close(number);
  desk.reopen(number, 'Grace');
  assert.equal(rules.status(find(tickets, number)), 'in progress');
  assert.match(screens.page(find(tickets, number)), / {2}reopened {2}yes/);
  assert.equal(mail.sent.at(-1)?.body, 'Hello Ada, Grace works on it now.');
});

test('an answered ticket that comes back needs an answer', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  desk.reply(number, 'It is on its way.');
  desk.close(number);
  desk.reopen(number, 'Grace');
  clock.forward(5);
  assert.equal(
    screens.report(tickets, clock.read()),
    'Open tickets\n  Billing: 1, late 1, soon 0',
  );
});

test('a ticket on hold is not late', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  desk.hold(number, 'Fast Hosting');
  clock.forward(5);
  assert.equal(rules.status(find(tickets, number)), 'on hold');
  assert.equal(
    screens.report(tickets, clock.read()),
    'Open tickets\n  Billing: 1, late 0, soon 0',
  );
});

test('no ticket goes on hold without a company', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  assert.throws(() => desk.hold(number, ''), /on hold needs a company/);
  assert.equal(rules.status(find(tickets, number)), 'in progress');
});

test('a closed ticket takes no other step', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  desk.close(number);
  mail.sent.length = 0;
  assert.throws(() => desk.assign(number, 'Omar'), /ticket 1 is closed/);
  assert.throws(() => desk.reply(number, 'Try again.'), /ticket 1 is closed/);
  assert.throws(() => desk.close(number), /ticket 1 is closed/);
  assert.throws(
    () => desk.postpone(new TicketId(number), new Hours(3)),
    /ticket 1 is closed/,
  );
  assert.equal(rules.status(find(tickets, number)), 'closed');
  assert.deepEqual(mail.sent, []);
});

test('only a closed ticket can be opened again', () => {
  const number = refund(desk);
  mail.sent.length = 0;
  assert.throws(() => desk.reopen(number, 'Grace'), /ticket 1 is open/);
  desk.assign(number, 'Grace');
  assert.throws(() => desk.reopen(number, 'Grace'), /is in progress/);
  desk.reply(number, 'It is on its way.');
  assert.throws(() => desk.reopen(number, 'Grace'), /ticket 1 is waiting/);
  assert.deepEqual(
    mail.sent.map((message) => message.to),
    ['grace@example.com', 'ada@example.com'],
  );
});

test('a new agent starts work on a ticket that waits', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  desk.reply(number, 'It is on its way.');
  desk.assign(number, 'Omar');
  assert.equal(rules.status(find(tickets, number)), 'in progress');
});

test('an urgent message says who the customer is', () => {
  const number = desk.submit(
    'ada@example.com',
    'It is down',
    'crash',
    'urgent',
  );
  desk.assign(number, 'Grace');
  const { body } = mail.sent.at(-1)!;
  assert.equal(body, 'It is down\nCustomer: Ada, a***@example.com');
});

test('the customer of an urgent ticket hears who works on it', () => {
  const number = desk.submit(
    'ada@example.com',
    'It is down',
    'crash',
    'urgent',
  );
  mail.sent.length = 0;
  desk.assign(number, 'Grace');
  const people = mail.sent.map((message) => message.to);
  assert.deepEqual(people, ['ada@example.com', 'grace@example.com']);
});

test('only an urgent ticket makes an urgent message', () => {
  const calm = refund(desk);
  const number = desk.submit(
    'ada@example.com',
    'It is down',
    'crash',
    'urgent',
  );
  desk.assign(calm, 'Omar');
  assert.equal(mail.sent.at(-1)?.urgent, false);
  desk.assign(number, 'Omar');
  assert.equal(mail.sent.at(-1)?.urgent, true);
});

test('the page of a closed ticket has the steps that are left', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  desk.close(number);
  const page = screens.page(find(tickets, number));
  assert.match(page, /\n {2}you can {3}receive, reopen$/);
});

test('a page shows a ticket nobody has', () => {
  const ticket = find(tickets, refund(desk));
  assert.deepEqual(screens.page(ticket).split('\n'), [
    'Ticket 1: Refund, please',
    '  team      Billing',
    '  agent     nobody yet',
    '  answer    within 4 h',
    '  status    open',
    '  you can   assign, postpone, receive, close',
  ]);
});

test('the customer is shown to the agent who has the ticket', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  const ticket = findFor(tickets, number, 'Grace');
  assert.equal(screens.contact(ticket), '  customer  Ada, ada@example.com');
});

test('the report counts the open tickets', () => {
  refund(desk);
  desk.close(refund(desk));
  // A vip ticket has one hour, so it is due soon from the start.
  desk.submit('ada@example.com', 'Refund, now', 'refund', 'vip');
  assert.equal(
    screens.report(tickets, clock.read()),
    'Open tickets\n  Billing: 2, late 0, soon 1',
  );
});

test('an empty desk has an empty report', () => {
  assert.equal(screens.report(tickets, clock.read()), 'Open tickets');
});

test('the poster lists the limits with one number', () => {
  assert.deepEqual(screens.poster().split('\n'), [
    'Answer these first',
    '  A vip ticket: 1 h',
    '  A customer who cannot log in: 4 h',
  ]);
});

const weekend: Call[] = [
  {
    email: 'ada@example.com',
    subject: 'The invoice is wrong',
    category: 'receipt',
    priority: 'normal',
    steps: new Checklist([]),
  },
  {
    email: 'ben@example.com',
    subject: 'I cannot log in',
    category: 'login',
    priority: 'high',
    steps: new Checklist([]),
  },
];

test('a list of calls opens a ticket for each one', () => {
  assert.deepEqual(desk.enter(weekend), [1, 2]);
  assert.deepEqual(
    mail.sent.map((message) => message.to),
    ['ada@example.com', 'ben@example.com'],
  );
});

test('one wrong call on the list, and nothing is saved', () => {
  const typo = {
    email: 'bne@example.com',
    subject: 'The app is slow',
    category: 'slow',
    priority: 'normal',
    steps: new Checklist([]),
  };
  assert.throws(() => desk.enter([...weekend, typo]), /bne@example\.com/);
  assert.equal(screens.report(tickets, clock.read()), 'Open tickets');
  assert.deepEqual(mail.sent, []);
});

test('every ticket gets the time of its own call', () => {
  const first = refund(desk);
  clock.forward(2);
  const second = refund(desk);
  assert.equal(find(tickets, first).deadline.opened, clock.now - 2 * 3_600);
  assert.equal(find(tickets, second).deadline.opened, clock.now);
});

test('a ticket is due soon, and then late', () => {
  // A high ticket has four hours.
  refund(desk);
  clock.forward(3);
  assert.equal(
    screens.report(tickets, clock.read()),
    'Open tickets\n  Billing: 1, late 0, soon 1',
  );
  clock.forward(2);
  assert.equal(
    screens.report(tickets, clock.read()),
    'Open tickets\n  Billing: 1, late 1, soon 0',
  );
});

test('a practice desk has its own tickets and messages', () => {
  const printed = new FakeMail();
  const practice = new Desk(
    new MemoryTickets(),
    new MemoryCustomers(),
    printed.send,
    clock.read,
  );
  practice.assign(refund(practice), 'Mia');
  assert.deepEqual(
    printed.sent.map((message) => message.to),
    ['ada@example.com', 'mia@example.com'],
  );
  assert.equal(screens.report(tickets, clock.read()), 'Open tickets');
  assert.deepEqual(mail.sent, []);
});

test('a removed ticket is gone from the desk', () => {
  refund(desk);
  const duplicate = refund(desk);
  mail.sent.length = 0;
  desk.remove(duplicate);
  assert.throws(() => find(tickets, duplicate), {
    message: 'there is no ticket 2',
  });
  assert.throws(() => desk.remove(duplicate), {
    message: 'there is no ticket 2',
  });
  assert.equal(
    screens.report(tickets, clock.read()),
    'Open tickets\n  Billing: 1, late 0, soon 0',
  );
  assert.deepEqual(mail.sent, []);
});

test('a little money goes back at once', () => {
  const number = refund(desk);
  mail.sent.length = 0;
  assert.equal(desk.refund(number, 20, 'Grace'), 'Grace');
  assert.equal(mail.sent.length, 1);
  assert.equal(mail.sent[0]?.to, 'ada@example.com');
  assert.equal(mail.sent[0]?.body, 'Hello Ada, you get 20 euros back.');
});

test('more money waits for a yes', () => {
  const number = refund(desk);
  mail.sent.length = 0;
  assert.equal(desk.refund(number, 120, 'Grace'), 'Frida');
  assert.deepEqual(mail.sent, [
    {
      to: 'frida@example.com',
      subject: 'Ticket 1: 120 euros back?',
      body: 'Refund, please\nGrace asks for your yes.',
    },
  ]);
  assert.equal(desk.refund(number, 120, 'Frida'), 'Frida');
  assert.equal(mail.sent.at(-1)?.to, 'ada@example.com');
});

test('a refund that cannot be sends nothing', () => {
  const number = refund(desk);
  mail.sent.length = 0;
  assert.throws(
    () => desk.refund(number, 20, 'Zoe'),
    /nobody at the desk is called Zoe/,
  );
  for (const euros of [0, 2.5, NaN]) {
    assert.throws(
      () => desk.refund(number, euros, 'Grace'),
      /starts at 1 euro/,
    );
  }
  assert.throws(
    () => desk.refund(number, 9_000, 'Grace'),
    /nobody at the desk may decide/,
  );
  assert.deepEqual(mail.sent, []);
});

test('a late ticket goes up hour by hour', () => {
  desk.assign(refund(desk), 'Grace');
  mail.sent.length = 0;
  clock.forward(4);
  assert.deepEqual(desk.escalate(), []);
  const told = [];
  for (let hour = 0; hour < 3; hour += 1) {
    clock.forward(1);
    told.push(...desk.escalate());
  }
  assert.deepEqual(told, [
    [1, 'Frida'],
    [1, 'Theo'],
    [1, 'Theo'],
  ]);
  assert.deepEqual(mail.sent[0], {
    to: 'frida@example.com',
    subject: 'Ticket 1 is late',
    body: 'Refund, please\nAgent: Grace',
  });
  assert.equal(mail.sent[1]?.to, 'theo@example.com');
});

test('a late ticket that nobody has goes up too', () => {
  refund(desk);
  clock.forward(5);
  assert.deepEqual(desk.escalate(), [[1, 'Frida']]);
  assert.equal(mail.sent.at(-1)?.body, 'Refund, please\nAgent: nobody yet');
});

test('an answered ticket goes to nobody higher', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  desk.reply(number, 'It is on its way.');
  clock.forward(5);
  assert.deepEqual(desk.escalate(), []);
});
