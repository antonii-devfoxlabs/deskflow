// The two stand-ins for a customer, tested without a database.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Email } from '../src/address.ts';
import {
  GuardedCustomer,
  LazyCustomer,
  NotAllowed,
  NotLoaded,
} from '../src/customer.ts';
import type { Customer } from '../src/ticket.ts';

const ADA: Customer = {
  id: 1,
  name: 'Ada',
  email: new Email('ada@example.com'),
  plan: 'business',
};

// A customer, and the number of every customer who was loaded.
function lazy(): { customer: Customer; loads: number[] } {
  const loads: number[] = [];
  const load = (number: number) => {
    loads.push(number);
    return ADA;
  };
  return { customer: new LazyCustomer(1, load), loads };
}

test('the number is known before the customer is loaded', () => {
  const { customer, loads } = lazy();
  assert.equal(customer.id, 1);
  assert.deepEqual(loads, []);
});

test('the customer is loaded once, at the first look', () => {
  const { customer, loads } = lazy();
  assert.equal(customer.name, 'Ada');
  assert.equal(customer.email.text, 'ada@example.com');
  assert.equal(customer.plan, 'business');
  assert.deepEqual(loads, [1]);
});

test('after a failed load, the next look asks again', () => {
  let busy = true;
  const customer = new LazyCustomer(1, () => {
    if (busy) {
      throw new Error('the disk is busy');
    }
    return ADA;
  });
  assert.throws(() => customer.name, {
    name: 'NotLoaded',
    message: 'customer 1 could not be loaded',
  });
  busy = false;
  assert.equal(customer.name, 'Ada');
});

test('an allowed look goes through the guard', () => {
  const { customer, loads } = lazy();
  const guarded = new GuardedCustomer(customer, true);
  assert.equal(guarded.id, 1);
  assert.deepEqual(loads, []);
  assert.equal(guarded.name, 'Ada');
  assert.equal(guarded.email.text, 'ada@example.com');
  assert.equal(guarded.plan, 'business');
  assert.deepEqual(loads, [1]);
});

test('a refused look loads nothing', () => {
  const { customer, loads } = lazy();
  const guarded = new GuardedCustomer(customer, false);
  assert.equal(guarded.id, 1);
  assert.throws(() => guarded.name, NotAllowed);
  assert.throws(() => guarded.email, NotAllowed);
  assert.throws(() => guarded.plan, NotAllowed);
  assert.deepEqual(loads, []);
});
