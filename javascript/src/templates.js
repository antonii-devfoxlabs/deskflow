// Templates: calls that are ready, all but the customer's address.

import { Checklist } from './checklist.js';
import { DeskError } from './errors.js';

// No customer has an empty address. So the desk refuses a template, and
// takes only a copy that somebody gave an address.
export const TEMPLATES = new Map([
  [
    'password',
    Object.freeze({
      email: '',
      subject: 'I forgot my password',
      category: 'password',
      priority: 'normal',
      steps: new Checklist([
        'Ask for the name',
        'Send the link',
        'Wait for the answer',
      ]),
    }),
  ],
  [
    'crash',
    Object.freeze({
      email: '',
      subject: 'The app crashes',
      category: 'crash',
      priority: 'high',
      steps: new Checklist([
        'Ask for the error',
        'Tell the developers',
        'Call back in an hour',
      ]),
    }),
  ],
  [
    'refund',
    Object.freeze({
      email: '',
      subject: 'I want my money back',
      category: 'refund',
      priority: 'normal',
      steps: new Checklist([
        'Ask for the order number',
        'Send the money back',
      ]),
    }),
  ],
]);

// The template with this name.
export function find(name) {
  const template = TEMPLATES.get(name);
  if (template === undefined) {
    throw new DeskError(`no template is called ${name}`);
  }
  return template;
}

// The same call for this customer; the template stays as it is.
export function clone(template, email) {
  return { ...template, email, steps: template.steps.clone() };
}

// A template made from a ticket: what it asks for, nothing else.
export function like(ticket) {
  const { subject, category, priority } = ticket;
  const steps = new Checklist([]);
  return Object.freeze({ email: '', subject, category, priority, steps });
}
