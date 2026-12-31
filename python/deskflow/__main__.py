"""One ticket through the whole desk: `python -m deskflow`."""

import time
from contextlib import closing

from deskflow import desk, morning, rules, screens, storage
from deskflow.delivery import deliver
from deskflow.vendor.mailer import outbox


def main() -> None:
    with closing(storage.connect()) as database:
        storage.reset(database)
        ticket = desk.submit(
            "ada@example.com",
            "Refund for order 1042",
            "refund",
            "high",
            deliver,
        )
        desk.submit(
            "ben@example.com", "The app is slow", "slow", "normal", deliver
        )
        print(screens.page(database, ticket))

        desk.assign(ticket, "Grace", deliver)
        print(f"Grace takes it: {rules.status(desk.find(database, ticket))}")
        morning.remind(database, deliver)
        desk.reply(ticket, "Your money is on its way.", deliver)
        print(f"Grace answers: {rules.status(desk.find(database, ticket))}")
        desk.close(ticket, deliver)
        print(f"Grace closes it: {rules.status(desk.find(database, ticket))}")

        print(screens.report(database, now=int(time.time())))
        print(screens.poster())
        print(f"Emails sent: {len(outbox)}")


if __name__ == "__main__":
    main()
