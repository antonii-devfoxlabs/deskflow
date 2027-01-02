"""Once an hour: somebody who can decide more hears of each late ticket.

Start it without any word: `python -m deskflow.escalate`
"""

import os
from contextlib import closing

from deskflow import delivery, wiring


def main() -> None:
    with closing(wiring.choose(os.environ)) as factory:
        for number, name in wiring.build(factory).desk.escalate():
            print(f"Ticket {number}: {name}")
        print(delivery.sent())


if __name__ == "__main__":
    main()
