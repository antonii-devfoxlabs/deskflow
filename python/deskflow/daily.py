"""Every morning, before the desk opens: `python -m deskflow.daily`."""

import os
from contextlib import closing

from deskflow import morning, screens, wiring
from deskflow.vendor.mailer import outbox


def main() -> None:
    with closing(wiring.choose(os.environ)) as factory:
        app = wiring.build(factory)
        for address in morning.remind(app.tickets, app.send):
            print(f"Not sent: {address}")
        print(screens.report(app.tickets, now=app.clock()))
        print(f"Emails sent: {len(outbox)}")


if __name__ == "__main__":
    main()
