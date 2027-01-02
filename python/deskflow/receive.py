"""A customer writes back, and the desk gets the text.

Ben writes about ticket 2: `python -m deskflow.receive 2 "It works now."`
"""

import os
import sys
from contextlib import closing

from deskflow import delivery, screens, wiring
from deskflow.desk import find


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit("Give the number of the ticket, and the customer's text.")
    number, text = int(sys.argv[1]), sys.argv[2]
    with closing(wiring.choose(os.environ)) as factory:
        app = wiring.build(factory)
        app.desk.receive(number, text)
        print(screens.page(find(app.tickets, number)))
    print(delivery.sent())


if __name__ == "__main__":
    main()
