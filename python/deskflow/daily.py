"""Every morning, before the desk opens: `python -m deskflow.daily`."""

import os
from contextlib import closing

from deskflow import morning, screens, wiring
from deskflow.vendor.mailer import outbox


def main() -> None:
    app = wiring.build(os.environ)
    with closing(app.database) as database:
        for address in morning.remind(database, app.send):
            print(f"Not sent: {address}")
        print(screens.report(database, now=app.clock()))
        print(f"Emails sent: {len(outbox)}")


if __name__ == "__main__":
    main()
