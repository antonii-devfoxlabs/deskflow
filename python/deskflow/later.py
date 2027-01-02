"""An agent gives the desk more time for a ticket.

Three more hours for ticket 2: `python -m deskflow.later 2 3h`
"""

import os
import sys
from contextlib import closing

from deskflow import desk, screens, wiring
from deskflow.deadline import Hours
from deskflow.number import TicketId


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit("Give the number of the ticket, and the hours.")
    ticket, hours = TicketId.read(sys.argv[1]), Hours.read(sys.argv[2])
    with closing(wiring.choose(os.environ)) as factory:
        app = wiring.build(factory)
        app.desk.postpone(ticket, hours)
        print(screens.page(desk.find(app.tickets, ticket.number)))


if __name__ == "__main__":
    main()
