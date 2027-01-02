"""Every morning, before the desk opens.

Say how to share the tickets, turns or fewest. Then name the agents who
are away: `python -m deskflow.daily fewest Grace`
"""

import os
import sys
from contextlib import closing

from deskflow import delivery, morning, screens, wiring
from deskflow.ways import WAYS


def main() -> None:
    if len(sys.argv) < 2 or sys.argv[1] not in WAYS:
        sys.exit("Say how to share the tickets: turns or fewest.")
    way, away = WAYS[sys.argv[1]], sys.argv[2:]
    with closing(wiring.choose(os.environ)) as factory:
        app = wiring.build(factory)
        for number, agent in app.desk.distribute(away, way):
            print(f"Ticket {number}: {agent}")
        for address in morning.remind(app.tickets, app.send):
            print(f"Not sent: {address}")
        print(screens.report(app.tickets, now=app.clock()))
        print(delivery.sent())


if __name__ == "__main__":
    main()
