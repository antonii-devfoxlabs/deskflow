"""Every morning, before the desk opens.

Name the agents who are away: `python -m deskflow.daily Grace`
"""

import os
import sys
from contextlib import closing

from deskflow import morning, screens, wiring
from deskflow.vendor.mailer import outbox


def main() -> None:
    with closing(wiring.choose(os.environ)) as factory:
        app = wiring.build(factory)
        for number, agent in app.desk.distribute(away=sys.argv[1:]):
            print(f"Ticket {number}: {agent}")
        for address in morning.remind(app.tickets, app.send):
            print(f"Not sent: {address}")
        print(screens.report(app.tickets, now=app.clock()))
        print(f"Emails sent: {len(outbox)}")


if __name__ == "__main__":
    main()
