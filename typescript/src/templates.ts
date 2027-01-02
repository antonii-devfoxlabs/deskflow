// Templates: calls that are ready, all but the customer's address.

import { Checklist } from './checklist.ts';
import { DeskError } from './errors.ts';
import type { Call, Ticket } from './ticket.ts';

// No customer has an empty address. So the desk refuses a template, and
// takes only a copy that somebody gave an address.
export const TEMPLATES = new Map<string, Call>([
  [
    'password',
    {
      email: '',
      subject: 'I forgot my password',
      category: 'password',
      priority: 'normal',
      steps: new Checklist([
        'Ask for the name',
        'Send the link',
        'Wait for the answer',
      ]),
    },
  ],
  [
    'crash',
    {
      email: '',
      subject: 'The app crashes',
      category: 'crash',
      priority: 'high',
      steps: new Checklist([
        'Ask for the error',
        'Tell the developers',
        'Call back in an hour',
      ]),
    },
  ],
  [
    'refund',
    {
      email: '',
      subject: 'I want my money back',
      category: 'refund',
      priority: 'normal',
      steps: new Checklist([
        'Ask for the order number',
        'Send the money back',
      ]),
    },
  ],
]);

// The template with this name.
export function find(name: string): Call {
  const template = TEMPLATES.get(name);
  if (template === undefined) {
    throw new DeskError(`no template is called ${name}`);
  }
  return template;
}

// The same call for this customer; the template stays as it is.
export function clone(template: Call, email: string): Call {
  return { ...template, email, steps: template.steps.clone() };
}

// A template made from a ticket: what it asks for, nothing else.
export function like(ticket: Ticket): Call {
  const { subject, category, priority } = ticket;
  const steps = new Checklist([]);
  return { email: '', subject, category, priority, steps };
}
