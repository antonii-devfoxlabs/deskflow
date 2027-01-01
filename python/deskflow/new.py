"""An agent opens a ticket for a customer who calls.

`python -m deskflow.new ada@example.com "The app is slow" slow normal`
"""

import os
import sys
from contextlib import closing

from deskflow import desk, screens, wiring
from deskflow.vendor.mailer import outbox


def main() -> None:
    if len(sys.argv) != 5:
        sys.exit("Give the address, subject, category and priority.")
    email, subject, category, priority = sys.argv[1:]
    with closing(wiring.choose(os.environ)) as factory:
        app = wiring.build(factory)
        number = app.desk.submit(email, subject, category, priority)
        print(screens.page(desk.brief(app.tickets, number)))
        print(f"Emails sent: {len(outbox)}")


if __name__ == "__main__":
    main()
