"""A customer writes again, so an agent opens a closed ticket again.

Grace takes ticket 1: `python -m deskflow.reopen 1 Grace`
"""

import os
import sys
from contextlib import closing

from deskflow import delivery, screens, wiring
from deskflow.desk import find


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit("Give the number of the ticket, and your name.")
    number, agent = int(sys.argv[1]), sys.argv[2]
    with closing(wiring.choose(os.environ)) as factory:
        app = wiring.build(factory)
        app.desk.reopen(number, agent)
        print(screens.page(find(app.tickets, number)))
    print(delivery.sent())


if __name__ == "__main__":
    main()
