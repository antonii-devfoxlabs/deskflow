"""How many open tickets each category has.

`python -m deskflow.overview`
"""

import os
from contextlib import closing

from deskflow import screens, wiring


def main() -> None:
    with closing(wiring.choose(os.environ)) as factory:
        tickets = wiring.reader(factory)
        print(screens.overview(tickets.active()))


if __name__ == "__main__":
    main()
