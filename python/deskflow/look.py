"""An agent opens a ticket, and sees its customer only on request.

`python -m deskflow.look 2` or `python -m deskflow.look 2 customer`
"""

import os
import sys
from contextlib import closing

from deskflow import desk, screens, wiring


def main() -> None:
    if len(sys.argv) < 2 or sys.argv[2:] not in ([], ["customer"]):
        sys.exit("Give the number of the ticket, then customer or nothing.")
    number = int(sys.argv[1])
    with closing(wiring.choose(os.environ)) as factory:
        app = wiring.build(factory)
        if sys.argv[2:] == ["customer"]:
            ticket = desk.find(app.tickets, number)
            print(screens.page(ticket))
            print(screens.contact(ticket))
        else:
            print(screens.page(desk.brief(app.tickets, number)))


if __name__ == "__main__":
    main()
