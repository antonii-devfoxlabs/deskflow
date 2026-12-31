# Deskflow

A support desk: customers send tickets, each ticket goes to a team
with a deadline, an agent answers it and closes it, and everyone it
concerns gets an email. It is the project of **Design Patterns in
Practice**, Level 2, on [devfoxlabs.com](https://www.devfoxlabs.com):
every module of the level refactors it one pattern further.

The same desk is written three times, once per language. Pick the
one you chose in the course and work in its folder only:

| Folder                      | Runs on                         |
| --------------------------- | ------------------------------- |
| [`python/`](python)         | Python 3.14                     |
| [`javascript/`](javascript) | Node.js 24.15 (24 LTS) or later |
| [`typescript/`](typescript) | Node.js 24.15 or later, TS 7    |

There is nothing to install beside the language and no account to
make. Tickets are kept in SQLite, a database in a single file, which
comes with Python and with Node.js. The one service the desk calls, a
mail provider, is a small stand-in in each language's `vendor/`
folder: it keeps every email in a list and sends nothing.

## Get it

```bash
git clone https://github.com/antonii-devfoxlabs/deskflow.git
cd deskflow
```

## Run it

Each version has a demo that takes one ticket through the desk and
prints it, and a test suite.

### Python

With [uv](https://docs.astral.sh/uv/):

```bash
cd python
uv run python -m deskflow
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
pytest
```

On Windows, create the environment with `py -3.14 -m venv .venv`
and activate it with `.venv\Scripts\activate`.

### JavaScript

```bash
cd javascript
npm start
npm test
```

### TypeScript

```bash
cd typescript
npm ci
npm start
npm test
```

`npm ci` installs exactly the versions `package-lock.json` names.
`npm start` and `npm test` both check the types with `tsc` first.
Then Node.js runs the `.ts` files directly.

A Node.js 24 older than 24.15 runs the desk too, and prints one
`ExperimentalWarning` about SQLite.

### What is where

One file per person who asks for changes, one for the morning email,
and one at the edge for the mail provider, with the same names in all
three languages:

| File       | What it holds                                     |
| ---------- | ------------------------------------------------- |
| `desk`     | The steps: open, assign, answer, close            |
| `rules`    | Which team, how fast, late or soon, the status    |
| `emails`   | The words of every email                          |
| `morning`  | Every morning: each agent's open tickets          |
| `delivery` | Hands an email to the mail provider               |
| `storage`  | The database file and its tables                  |
| `screens`  | What the support team reads: page, report, poster |

TypeScript has one more, `ticket`: the types the others share.

### What the demo prints

The same in all three languages:

```text
Ticket 1: Refund for order 1042
  customer  Ada
  team      Billing
  agent     nobody yet
  answer    within 4 h
  status    open
Grace takes it: in progress
Grace answers: waiting for the customer
Grace closes it: closed
Open tickets
  Technical: 1, late 0, soon 0
Answer these first
  A vip ticket: 1 h
  A customer who cannot log in: 4 h
Emails sent: 7
```

The demo writes its tickets to `deskflow.db` in the folder you run it
from, and starts that file again on every run. Set `DESKFLOW_DB` to
keep it somewhere else. The tests set it to `:memory:`, a database
without a file.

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
