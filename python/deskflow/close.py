"""An agent closes the tickets that are done.

Two tickets at once: `python -m deskflow.close 2 3`
"""

import os
import sys
from contextlib import closing

from deskflow import delivery, wiring
from deskflow.number import TicketId


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit("Give the numbers of the tickets.")
    tickets = [TicketId.read(word) for word in sys.argv[1:]]
    with closing(wiring.choose(os.environ)) as factory:
        for ticket in wiring.build(factory).desk.close_all(tickets):
            print(f"Ticket {ticket.number} is closed")
    print(delivery.sent())


if __name__ == "__main__":
    main()
