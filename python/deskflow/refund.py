"""A customer gets money back, or somebody is asked for a yes.

Grace gives back 20 euros: `python -m deskflow.refund 1 20 Grace`
"""

import os
import sys
from contextlib import closing

from deskflow import delivery, wiring


def main() -> None:
    if len(sys.argv) != 4:
        sys.exit("Give the number of the ticket, the euros and your name.")
    number, euros, asks = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
    with closing(wiring.choose(os.environ)) as factory:
        name = wiring.build(factory).desk.refund(number, euros, asks)
        print(f"Ticket {number}, {euros} euros: {name} decides")
        print(delivery.sent())


if __name__ == "__main__":
    main()
