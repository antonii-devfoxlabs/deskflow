// The categories of every team.

import { Codes, Group, Retired, Single } from './tree.js';

const UPLOAD = new Group('upload', [
  new Single('photo'),
  new Single('video'),
]);

export const CRASH = new Group('crash', [new Single('startup'), UPLOAD]);

/** @type {Record<string, import('./tree.js').Category[]>} */
export const TEAMS = {
  Billing: [
    new Group('payments', [new Single('refund'), new Retired('receipt')]),
    new Group('plans', [new Single('upgrade'), new Single('cancel')]),
  ],
  Technical: [
    new Group('account', [new Single('login'), new Single('password')]),
    new Group('app', [CRASH, new Single('slow'), new Codes('E', 9)]),
  ],
};
