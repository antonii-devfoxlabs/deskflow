"""One ticket through the whole desk: `python -m deskflow`."""

import os
from contextlib import closing

from deskflow import rules, screens, wiring
from deskflow.desk import find
from deskflow.memory import MemoryFactory
from deskflow.vendor.mailer import outbox
from deskflow.wiring import PartsFactory


def main() -> None:
    if os.environ.get("DESKFLOW_MODE") == "test":
        # A test starts this program: no file, and no email leaves.
        run(MemoryFactory())
    else:
        with closing(wiring.choose(os.environ)) as factory:
            run(factory)


def run(factory: PartsFactory) -> None:
    app = wiring.build(factory)
    desk, tickets = app.desk, app.tickets
    ticket = desk.submit(
        "ada@example.com", "Refund for order 1042", "refund", "high"
    )
    slow = desk.submit("ben@example.com", "The app is slow", "slow", "normal")
    print(screens.page(tickets, ticket))

    desk.assign(ticket, "Grace")
    print(f"Grace takes it: {rules.status(find(tickets, ticket))}")
    desk.assign(slow, "Omar")
    desk.reply(ticket, "Your money is on its way.")
    print(f"Grace answers: {rules.status(find(tickets, ticket))}")
    desk.close(ticket)
    print(f"Grace closes it: {rules.status(find(tickets, ticket))}")

    print(screens.report(tickets, now=app.clock()))
    print(screens.poster())
    print(f"Emails sent: {len(outbox)}")


if __name__ == "__main__":
    main()
