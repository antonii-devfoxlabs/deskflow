# Deskflow

A support desk: customers send tickets, each ticket goes to a team
with a deadline, an agent answers it and closes it, and everyone it
concerns gets a message: by email, in a chat, by SMS or as a push message
on a phone. It is the project of **Design Patterns in Practice**, Level 2, on
[devfoxlabs.com](https://www.devfoxlabs.com): every module of the level
refactors it one pattern further.

The same desk is written three times, once per language. Pick the
one you chose in the course and work in its folder only:

| Folder                      | Runs on                         |
| --------------------------- | ------------------------------- |
| [`python/`](python)         | Python 3.14                     |
| [`javascript/`](javascript) | Node.js 24.15 (24 LTS) or later |
| [`typescript/`](typescript) | Node.js 24.15 or later, TS 7    |

There is nothing to install beside the language and no account to
make. Tickets are kept in SQLite, a database in a single file, which
comes with Python and with Node.js. The desk calls four services: a
mail provider, a chat, an SMS provider and a push provider. Each one is
a small stand-in in each language's `vendor/` folder: it keeps everything
in a list and sends nothing.

## Get it

```bash
git clone https://github.com/antonii-devfoxlabs/deskflow.git
cd deskflow
```

## Run it

Each version has eighteen programs and a test suite. The demo takes one
ticket through the desk and prints it. The daily program gives the
tickets that nobody has to the agents, sends each agent their open
tickets and prints the report. Say how to share the tickets, `turns` or
`fewest`. Then name the agents who are away, and they get no new ticket.
The answer program
answers one ticket: give it the number of the ticket and your text.
The look program shows the page of one ticket: give it the number. Add
the word `customer` and your name to read who sent it, or `greeting` and
your name for the first words of your answer. The new program
opens a ticket for a customer who calls: give it the address, the
subject, the category and the priority. The repeat program opens the same
ticket for one customer or for many: give it the name of a template, or
the number of a ticket, and then the addresses. The signup program puts a
new customer on the list: give it the name and the address. The later
program gives the desk more time for a ticket: give it the number and the
hours, such as `3h`. The outage program gives every open ticket more time,
when nobody can work for some hours: give it the hours. The close program
closes the tickets that are done: give it their numbers. The reopen program
opens a closed ticket again, when the customer still has the problem: give it
the number and the name of the agent who takes it. The receive program is for
a customer who writes back: give it the number and the customer's text, and an
agent gets a message. The hold program is for an agent who waits for
another company, such as the bank: give it the number and the name of the
company. The refund program gives a customer money back: give it the number,
the euros and your name. If it is more than you may give, somebody else is
asked. The escalate program is for every hour: it tells somebody who can decide
more about each late ticket. The overview program
prints how many open tickets each category has. These fifteen use the tickets
and customers that the demo left, so run the demo first. The choices program
prints every category that a new ticket can have, and how many each team has.
The moves program prints where a ticket can go, as text for Mermaid. GitHub
draws a picture from this text.

### Python

With [uv](https://docs.astral.sh/uv/):

```bash
cd python
uv run python -m deskflow
uv run python -m deskflow.daily turns
uv run python -m deskflow.daily fewest Grace
uv run python -m deskflow.answer 2 "Try it again now."
uv run python -m deskflow.look 2
uv run python -m deskflow.look 2 customer Omar
uv run python -m deskflow.choices
uv run python -m deskflow.overview
uv run python -m deskflow.new ada@example.com "The app is slow" slow normal
uv run python -m deskflow.repeat password ada@example.com ben@example.com
uv run python -m deskflow.signup Cleo cleo@example.com
uv run python -m deskflow.later 2 3h
uv run python -m deskflow.outage 2h
uv run python -m deskflow.close 2 3
uv run python -m deskflow.reopen 1 Grace
uv run python -m deskflow.receive 2 "It works now."
uv run python -m deskflow.hold 1 "Fast Hosting"
uv run python -m deskflow.refund 2 120 Grace
uv run python -m deskflow.escalate
uv run python -m deskflow.moves
uv run pytest
```

uv reads the Python version from `.python-version` (3.14) and
downloads that Python the first time if it is not installed yet.

Without uv, in a virtual environment:

```bash
cd python
python3.14 -m venv .venv
source .venv/bin/activate
pip install "pytest>=9"
python -m deskflow
python -m deskflow.daily turns
python -m deskflow.daily fewest Grace
python -m deskflow.answer 2 "Try it again now."
python -m deskflow.look 2
python -m deskflow.look 2 customer Omar
python -m deskflow.choices
python -m deskflow.overview
python -m deskflow.new ada@example.com "The app is slow" slow normal
python -m deskflow.repeat password ada@example.com ben@example.com
python -m deskflow.signup Cleo cleo@example.com
python -m deskflow.later 2 3h
python -m deskflow.outage 2h
python -m deskflow.close 2 3
python -m deskflow.reopen 1 Grace
python -m deskflow.receive 2 "It works now."
python -m deskflow.hold 1 "Fast Hosting"
python -m deskflow.refund 2 120 Grace
python -m deskflow.escalate
python -m deskflow.moves
pytest
```

On Windows, create the environment with `py -3.14 -m venv .venv`
and activate it with `.venv\Scripts\activate`.

### JavaScript

```bash
cd javascript
npm start
npm run daily turns
node src/daily.js fewest Grace
node src/answer.js 2 "Try it again now."
node src/look.js 2
node src/look.js 2 customer Omar
node src/choices.js
node src/overview.js
node src/new.js ada@example.com "The app is slow" slow normal
node src/repeat.js password ada@example.com ben@example.com
node src/signup.js Cleo cleo@example.com
node src/later.js 2 3h
node src/outage.js 2h
node src/close.js 2 3
node src/reopen.js 1 Grace
node src/receive.js 2 "It works now."
node src/hold.js 1 "Fast Hosting"
node src/refund.js 2 120 Grace
node src/escalate.js
node src/moves.js
npm test
```

### TypeScript

```bash
cd typescript
npm ci
npm start
npm run daily turns
node src/daily.ts fewest Grace
node src/answer.ts 2 "Try it again now."
node src/look.ts 2
node src/look.ts 2 customer Omar
node src/choices.ts
node src/overview.ts
node src/new.ts ada@example.com "The app is slow" slow normal
node src/repeat.ts password ada@example.com ben@example.com
node src/signup.ts Cleo cleo@example.com
node src/later.ts 2 3h
node src/outage.ts 2h
node src/close.ts 2 3
node src/reopen.ts 1 Grace
node src/receive.ts 2 "It works now."
node src/hold.ts 1 "Fast Hosting"
node src/refund.ts 2 120 Grace
node src/escalate.ts
node src/moves.ts
npm test
```

`npm ci` installs exactly the versions `package-lock.json` names.
`npm start`, `npm run daily` and `npm test` check the types with
`tsc` first.
Then Node.js runs the `.ts` files directly.

A Node.js 24 older than 24.15 runs the desk too, and prints one
`ExperimentalWarning` about SQLite.

### What is where

One file per person who asks for changes, one for the morning message,
one at the edge for the providers, and one that joins them all,
with the same names in all three languages:

| File         | What it holds                                     |
| ------------ | ------------------------------------------------- |
| `desk`       | The steps of a ticket, and the slots they need    |
| `state`      | Where a ticket can go, and what it has there      |
| `teams`      | The teams, in the order that a ticket asks them   |
| `people`     | Who is at the desk, and whom each one asks next   |
| `ways`       | How the new tickets are shared: turns or fewest   |
| `errors`     | The error of a step that is refused               |
| `rules`      | How fast, late or soon, the status                |
| `address`    | An email address, which checks itself             |
| `number`     | The number of a ticket, which checks itself       |
| `deadline`   | Hours and a deadline, which check themselves      |
| `categories` | Every team's categories, one inside another       |
| `tree`       | The kinds of category, and what each one answers  |
| `messages`   | The words of every message, for any channel       |
| `channels`   | How a message goes out: email, chat, SMS, push    |
| `contacts`   | Which channel each person wants                   |
| `morning`    | Every morning: each agent's open tickets          |
| `delivery`   | The way to the channel: a guard and a log         |
| `storage`    | SQLite: its tables, the tickets and the customers |
| `customer`   | Two stand-ins: a customer who waits, and a guard  |
| `guard`      | A stand-in for any object, with a list of names   |
| `templates`  | Calls that are ready, all but the address         |
| `checklist`  | The steps for the agent, no step twice            |
| `screens`    | What the support team reads: page, report, lists  |
| `memory`     | The same parts in memory: no file, no message     |
| `wiring`     | One factory for each place, and how parts join    |
| `daily`      | The morning's program: who does what today        |
| `answer`     | An agent's program: answers one ticket            |
| `look`       | An agent's program: the page of one ticket        |
| `choices`    | An agent's program: every category                |
| `overview`   | The manager's program: tickets by category        |
| `new`        | An agent's program: opens a ticket by hand        |
| `repeat`     | An agent's program: one ticket for many           |
| `signup`     | An agent's program: a new customer on the list    |
| `later`      | An agent's program: more time for a ticket        |
| `outage`     | An agent's program: more time for every ticket    |
| `close`      | An agent's program: closes the finished tickets   |
| `reopen`     | An agent's program: opens a closed ticket again   |
| `receive`    | An agent's program: a customer writes back        |
| `hold`       | An agent's program: wait for another company      |
| `refund`     | An agent's program: gives money back              |
| `escalate`   | Every hour: who hears of each late ticket         |
| `moves`      | For this file: where a ticket can go, as text     |

TypeScript has one more, `ticket`: the types the others share.

### What the demo prints

The same in all three languages:

```text
Ticket 1: Refund for order 1042
  team      Billing
  agent     nobody yet
  answer    within 4 h
  status    open
  you can   assign, postpone, receive, close
Grace takes it: in progress
Grace answers: waiting for the customer
Grace closes it: closed
Open tickets
  Technical: 1, late 0, soon 0
Answer these first
  A vip ticket: 1 h
  A customer who cannot log in: 4 h
Sent: email 1, chat 3, SMS 1, push 2
```

Then the daily program prints this, with either word. It also names every address whose
message the provider refused:

```text
Open tickets
  Technical: 1, late 0, soon 0
Sent: email 1, chat 0, SMS 0, push 0
```

### Templates

The file `templates` holds three calls that are ready, all but the
address of the customer: `password`, `crash` and `refund`. The repeat
program makes a copy for every address, and the desk opens a ticket for
each copy, or for none if one address is wrong. A new template is one
more entry there.

Every template brings the steps that the agent follows, in a checklist.
A checklist makes its own copy with `clone`, so a step that the program
adds for one customer is on no other page. A customer on the business
plan gets one step more.

### Categories

The file `categories` holds the categories of every team. There are four
kinds, in the file `tree`: one category, a retired one, which nobody
chooses any more, the error codes of the app, and a group, which holds
more categories. A group can hold groups, as deep as the desk needs.

Every kind answers two questions: `has` (is this name the category
itself, or anywhere inside it?) and `lines` (what does an agent read?).
So no other code asks which kind it has. A loop over a category gives the
names that an agent can choose, one after the other. For a new question,
the code that asks it writes this loop, and `tree` stays as it is. To
split a category into smaller ones, change only the data. A new kind is
one more class in `tree`.

### What the desk checks

The desk refuses two kinds of wrong text where they come in. A priority is
one of the words in `PRIORITIES` in the file `rules`, and a new customer
needs an address with one `@`. A category that no team knows is no error:
the ticket goes to the last team, General.

An address is an object of the class `Email`, from the file `address`. It
checks its text when it is made, so there is no `Email` with a wrong form.
Nobody can change one: `hidden` gives back a new text, and the address
stays as it is. The check looks only at the form. It cannot know if the
address exists.

Two addresses with the same text are equal, and so are two objects of the
class `TicketId` with the same number. In Python, ask with `==` or `in`. In
JavaScript and TypeScript, ask with `equals`: `===`, `includes` and a `Set`
ask if it is one object. An `Email` keeps its text in small letters, so
`Ada@Example.com` and `ada@example.com` are one address here. This is a
decision of the desk, and it is written in one place, in `address`. The
desk makes an `Email` from every address that somebody types. A customer
who is in the database with capital letters is not found. Change such an
address once, by hand.

Where the desk meets the world, an address is text: in the database, in a
`Message`, in `contacts`, and in a call that somebody typed. Read `text` to
get it, and make an `Email` from a text that should become an address.

The file `deadline` has two more such classes. `Hours` is a whole number from
1 to 72, because no rule lets a ticket wait longer. `SlaDeadline` holds two
times that belong together: when the ticket came, and when the answer is due.
The second is always after the first. To give a ticket more time, ask for
`later`. It gives back a new deadline, and checks it in the same way. SLA is
short for service level agreement: the time that the desk promises to its
customers.

What somebody types becomes a value with `read`: `TicketId.read` takes `24`,
and `Hours.read` takes `3h`. So nobody can give the hours in the place of the
ticket. The form says nothing about the world: if there is no ticket 24, the
desk answers that, in `find`.

In the database, a deadline is two columns, `opened` and `due`. `storage`
makes the `SlaDeadline` when it reads a ticket. If a row is wrong there, the
program stops with an error, and so does every list with this ticket. Change
the row once, by hand.

Every time is a whole number of seconds: the clock, `opened` and `due`. An
hour is `HOUR` in the file `deadline`.

### Where a ticket is

A ticket is in one state: open, in progress, waiting, on hold or closed. A new
ticket is open. The ticket and the database keep only the word. The moves
program draws this picture:

```mermaid
stateDiagram-v2
  state "open" as open
  state "in progress" as in_progress
  state "waiting" as waiting
  state "on hold" as on_hold
  state "closed" as closed
  [*] --> open
  open --> in_progress: assign
  open --> closed: close
  in_progress --> waiting: reply
  in_progress --> closed: close
  in_progress --> on_hold: hold
  waiting --> in_progress: assign
  waiting --> in_progress: receive
  waiting --> closed: close
  on_hold --> in_progress: assign
  on_hold --> waiting: reply
  on_hold --> in_progress: receive
  on_hold --> closed: close
  closed --> open: receive
  closed --> in_progress: reopen
```

The picture comes from a table, `MOVES` in the file `state`. It has one row
for each state. The row has the steps that the state allows, and where each of
them takes the ticket. Some steps keep the state, such as more time for a
ticket. They are in the table, and not in the picture.

One function reads the table for the desk: `move`. It gives back a changed
copy of the ticket. If the step is not in the row, it stops with an error, and
so nothing is saved and nothing is sent. The page reads the same row, for the
line that starts with `you can`. So the page cannot offer a step that the
desk refuses.

A ticket that leaves the state closed has come back, so `move` sets
`reopened`. The new deadline belongs to one step, so it is in that step of
`desk`.

Two more small things are beside the table: the words for the page, and the
states in which the customer waits for the desk. Only a ticket in one of these
can be late.

A new state is one word, one row and one shape, and one step in another row
that leads to it. The tests ask for them. The two storages compare the word
themselves, to leave out the closed tickets, and the page does it for the
company.

Two things about a ticket are not states, because they can be true in any of
them. `reopened` says that the ticket was closed before. The page of such a
ticket has one line more. `removed` hides a ticket that was opened by mistake.

### What a ticket has in each state

Each state has its own shape, with only the fields that make sense in it:

| State       | Agent         | Company  |
| ----------- | ------------- | -------- |
| open        | nobody        | no field |
| in progress | always        | no field |
| waiting     | always        | no field |
| on hold     | always        | always   |
| closed      | one or nobody | no field |

One function in the file `state` builds them: `shape`. It takes only what the
state has, and stops with an error if something is missing. `move` calls it
after each step, with the new agent or the new company that the step brings.
So a ticket on hold always says which company it waits for, and the company
goes when the ticket goes on.

The database has both columns in every row. So the storage calls `shape` too,
for each row that it reads. In TypeScript, the types say the same, and the
compiler checks every place that reads a ticket. Where a ticket may have no
agent, the code still asks.

### Which team gets a new ticket

A new ticket asks one team after the other. The first team that says yes
takes it, and no other team is asked. The teams are in `CHAIN`, in the
file `teams`, in this order:

| Team      | Takes                                        | Room for |
| --------- | -------------------------------------------- | -------- |
| On call   | Every urgent ticket                          | 2        |
| Billing   | Its categories, in the file `categories`     | 3        |
| Technical | Its categories, in the file `categories`     | 4        |
| Helpers   | `login` and `password`, if Technical is full | 3        |
| General   | Every ticket that comes this far             | No limit |

The room counts the open tickets of the team. A closed ticket makes room
again. Every team knows only its own answer, never who is asked next. So a
new team is one more entry in `CHAIN`, and its place in the list decides
when it is asked. Keep General last: it never says no, so a team after it
would get no ticket.

The team is chosen once, when the ticket is opened. The ticket stays in
this team, also when it is closed and opened again.

### Who says yes, and who helps with a late ticket

Every person at the desk knows one other person: whom to ask next. They are in
the file `people`:

| Person | May give back    | Asks next | A late ticket                          |
| ------ | ---------------- | --------- | -------------------------------------- |
| Mia    | Up to 20 euros   | Grace     | Goes up at once                        |
| Grace  | Up to 50 euros   | Frida     | Goes up at once                        |
| Omar   | Up to 50 euros   | Frida     | Goes up at once                        |
| Frida  | Up to 500 euros  | Theo      | Goes up when it is two full hours late |
| Theo   | Up to 5000 euros | Nobody    | Stays, however late it is              |

Two questions go along this chain. `decides` starts with the person who wants
to give money back, and stops at the first who may. More than 5000 euros is an
error: nobody at the desk may say yes. `helps` starts with the agent who has the
ticket, and the time decides how far it goes. Here the last person never says
no. A ticket that nobody has starts with Frida.

The refund program sends the question to the person who decides. This person
says yes with the same command and their own name. Deskflow sends the messages
only: it pays nothing, and it keeps no list of the questions. The program
believes the name that you type: nobody signs in here.

Start the escalate program once an hour. It remembers nothing, so if you start
it twice, people get the message twice. Put a new person between two others
with one more entry in `people`, and change whom the one below asks next.

### Who gets the new tickets

Every morning the daily program gives the tickets that nobody has to the
agents who are at work. There are two ways to share them, and you pick one:

| Word     | Who gets the next ticket                            |
| -------- | --------------------------------------------------- |
| `turns`  | One agent after the other, in the order of the list |
| `fewest` | The agent who has the fewest tickets now            |

Without one of these words the program stops, and no ticket moves. Each way
is one function in the file `ways`. A way never picks another way: the
whole list is shared in the way that you picked. The state of a ticket is
different. Nobody picks it: you ask for a step, such as `close 2`, and the
table in the file `state` says where the ticket goes, or that it may not go.

### Who may see a customer

Only the agent who has a ticket may see its customer. The rule is in the
file `rules`. For one agent, the desk gives out the ticket with
`find_for` (`findFor` in JavaScript and TypeScript), and a guard stands
in front of the customer. So a screen that gets its ticket there cannot
forget the check. If the agent may not look, the database is not asked.
The look program believes the name that you type: nobody signs in here.

The customer is loaded at the first look. If this fails, the page of the
ticket is still there, and the next look asks again. Each step of the desk
reads the customer before it saves, so a failed load changes nothing.

### Programs that only show something

The look program and the overview program change nothing. So they do not
get the tickets themselves. `wiring.reader` gives them the tickets behind
a guard, from the file `guard`. Its list is short: `get` and `active`. Any
other name stops the program with an error, and so does a new method that
nobody thought of. The guard works in front of any object.

### Messages and channels

There are two short lists. The file `messages` has one function for every
kind of message. It knows the ticket and the words, and no channel. The
file `channels` has one function for every channel. It knows the provider
and its limits, and no kind of message. So a new kind is one function, and
it goes out on every channel. A new channel is one function too, and it
takes every kind.

The two lists meet in one place: every channel is a `Send` of the file
`desk`, which takes any `Message`. `delivery.reach` looks up the person in
the file `contacts` and takes their channel. Ada reads the desk in the
chat, and Ben gets an SMS. Grace gets a push message, which pops up on her
phone. Everyone else gets an email.

One SMS holds 160 characters here. A longer text goes out in parts, cut at
the spaces.

A `Message` says everything in the desk's own words. An urgent one has
`urgent`, and each channel decides what to do with it: an email writes
URGENT in the subject, and a push message makes the phone ring. The chat
and the SMS leave it out, because only customers get those. An urgent
message shows only the first letter of the customer's address, because
other people can see the phone. And the customer of an urgent ticket hears
at once who works on it. The providers' words, such as the name of a
sound, stay in `channels`, in the one function that talks to this
provider. That function is an adapter. If the provider changes a word,
nobody else notices.

To add a channel, write its function in `channels`, and give it a name in
`wiring`. Then people in `contacts` can have it. `delivery.sent` counts
what left, so it needs the new channel too.

### Addresses that get no message

Sometimes an address must get no message for a while, because somebody
else may read the mailbox. Put it into the setting `DESKFLOW_STOPPED`. For
more than one address, put a space between them. Capital letters make no
difference.

Two functions in `delivery` stand in front of the send, and each has one
job. `guarded` refuses a stopped address with the error `NotSent`.
`logged` writes one line for every message, and adds `(not sent)` if it was
refused. `wiring` joins them, with the log on the outside. So the log
also sees what the guard refuses. You can take the log out, and the guard
still works.

If a word in the setting has not the form of an address, the program stops
at the start, and the error names the word. A wrong letter is harder to
see: the address looks right, and nobody is stopped. So check the daily
program: it prints `Not sent` and the address if this agent has open
tickets. The desk saves before it sends a message. If you give a ticket to
an agent with a stopped address, the ticket is theirs, and then the
program stops with the error. So name this agent when you start the daily
program. Then they get no new ticket.

### Where the files go

The programs keep the tickets in `deskflow.db`, and write a line to
`messages.log` for every message. Both files are in the
folder you run the programs from. The demo starts the tickets again
on every run. The log only grows; delete it when you like.

An older `deskflow.db` gets the columns `agent_name`, `reopened` and `state`
when a program opens it. Its tickets stay. An older file says where a ticket
is with three columns, `started`, `waiting` and `closed`, and they become one
`state`. Two of them can be 1 at once. Then `closed` comes first. A ticket that
was opened again and waits goes back to in progress, so its agent looks at it.
A ticket that nobody has becomes open.

It gets the column `company` too. An older file does not say whom a ticket on
hold waits for. So such a ticket goes back to in progress, and its agent can
put it on hold again, with the company.

There are two settings. `DESKFLOW_STOPPED` is described above.
`DESKFLOW_MODE` says where the program runs:

| `DESKFLOW_MODE` | For           | Tickets       | Messages                  |
| --------------- | ------------- | ------------- | ------------------------- |
| `real`          | The real desk | `deskflow.db` | Leave, and `messages.log` |
| `practice`      | Your laptop   | `practice.db` | Only to `practice.log`    |
| `test`          | The tests     | In memory     | Only in memory            |

Without this setting, the mode is `real`. Any other word is an error. In
the mode `test`, the tickets are gone when the program ends. So the daily
program finds nothing there, and the answer program stops with an error.

`wiring` is the only file that reads the settings. It makes one factory
from them, and the factory brings every part that touches the world: the
tickets, the customers and the way out for the messages. So nobody can join
the real tickets with the messages of a practice.

The tests bring parts of their own. The file `memory` holds messages that
are only kept in a list and a storage in memory, and a factory that makes
them as one family. So the tests of the desk need no database. The clock
that a test can move on is in `fakes`, beside the tests.

The tests of `programs` start the programs as you do, in an empty folder:
the demo in the mode `test`, and all of them, one after another, in the
mode `practice`.

The storage in memory has to answer as SQLite does. The `contract` tests
ask both the same questions. Only they, the tests of `storage`, and some
tests of `wiring` and `programs` open a database. Mostly it is
`:memory:`, one without a file. Where a test uses a real file, the file is
in a folder of its own.

## The course's tags

`mNN` is the desk as Module NN of the level starts: `m01`, `m02` and
so on. `lesson-2.M.L` is the desk after lesson L of Module M. To see
the desk at one lesson, or to start again from it:

```bash
git switch --detach lesson-2.1.1
git switch -c my-deskflow m01
```

`main` is always the newest state the course has reached.

## License

[MIT](LICENSE)
