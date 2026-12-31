"""One ticket through the whole desk: `python -m deskflow`."""

import time
from contextlib import closing

from deskflow import morning, rules, screens, storage
from deskflow.delivery import deliver
from deskflow.desk import Desk, find
from deskflow.vendor.mailer import outbox


def clock() -> int:
    """The real time, in seconds since 1970."""
    return int(time.time())


def main() -> None:
    with closing(storage.connect()) as database:
        storage.reset(database)
        desk = Desk(database, deliver, clock)
        ticket = desk.submit(
            "ada@example.com", "Refund for order 1042", "refund", "high"
        )
        desk.submit("ben@example.com", "The app is slow", "slow", "normal")
        print(screens.page(database, ticket))

        desk.assign(ticket, "Grace")
        print(f"Grace takes it: {rules.status(find(database, ticket))}")
        morning.remind(database, deliver)
        desk.reply(ticket, "Your money is on its way.")
        print(f"Grace answers: {rules.status(find(database, ticket))}")
        desk.close(ticket)
        print(f"Grace closes it: {rules.status(find(database, ticket))}")

        print(screens.report(database, now=clock()))
        print(screens.poster())
        print(f"Emails sent: {len(outbox)}")


if __name__ == "__main__":
    main()
