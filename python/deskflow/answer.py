"""An agent answers a ticket: `python -m deskflow.answer 2 "Your text"`."""

import os
import sys
from contextlib import closing

from deskflow import desk, screens, wiring
from deskflow.vendor.mailer import outbox


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit("Give the number of the ticket, and your answer.")
    number, text = int(sys.argv[1]), sys.argv[2]
    with closing(wiring.choose(os.environ)) as factory:
        app = wiring.build(factory)
        app.desk.reply(number, text)
        print(screens.page(desk.brief(app.tickets, number)))
        print(f"Emails sent: {len(outbox)}")


if __name__ == "__main__":
    main()
