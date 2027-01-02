"""An agent waits for another company, so a ticket goes on hold.

Omar waits for Fast Hosting: `python -m deskflow.hold 2 "Fast Hosting"`
"""

import os
import sys
from contextlib import closing

from deskflow import screens, wiring
from deskflow.desk import find


def main() -> None:
    if len(sys.argv) not in (2, 3):
        sys.exit("Give the number of the ticket, and the company.")
    number = int(sys.argv[1])
    company = sys.argv[2] if len(sys.argv) == 3 else None
    with closing(wiring.choose(os.environ)) as factory:
        app = wiring.build(factory)
        app.desk.hold(number, company)
        print(screens.page(find(app.tickets, number)))


if __name__ == "__main__":
    main()
