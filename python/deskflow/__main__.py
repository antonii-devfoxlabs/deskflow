"""One ticket through the whole desk: `python -m deskflow`."""

import os
from contextlib import closing

from deskflow import delivery, rules, screens, wiring
from deskflow.desk import find


def main() -> None:
    with closing(wiring.choose(os.environ)) as factory:
        factory.reset()
        app = wiring.build(factory)
        desk, tickets = app.desk, app.tickets
        ticket = desk.submit(
            "ada@example.com", "Refund for order 1042", "refund", "high"
        )
        slow = desk.submit(
            "ben@example.com", "The app is slow", "slow", "normal"
        )
        print(screens.page(find(tickets, ticket)))

        desk.assign(ticket, "Grace")
        print(f"Grace takes it: {rules.status(find(tickets, ticket))}")
        desk.assign(slow, "Omar")
        desk.reply(ticket, "Your money is on its way.")
        print(f"Grace answers: {rules.status(find(tickets, ticket))}")
        desk.close(ticket)
        print(f"Grace closes it: {rules.status(find(tickets, ticket))}")

        print(screens.report(tickets, now=app.clock()))
        print(screens.poster())
        print(delivery.sent())


if __name__ == "__main__":
    main()
