"""An agent waits for somebody else, so a ticket goes on hold.

Omar waits for the bank: `python -m deskflow.hold 2`
"""

import os
import sys
from contextlib import closing

from deskflow import screens, wiring
from deskflow.desk import find


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("Give the number of the ticket.")
    number = int(sys.argv[1])
    with closing(wiring.choose(os.environ)) as factory:
        app = wiring.build(factory)
        app.desk.hold(number)
        print(screens.page(find(app.tickets, number)))


if __name__ == "__main__":
    main()
