"""Nobody can work for some hours, so every open ticket gets more time.

Two more hours for all of them: `python -m deskflow.outage 2h`
"""

import os
import sys
from contextlib import closing

from deskflow import wiring
from deskflow.deadline import Hours


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("Give the hours.")
    hours = Hours.read(sys.argv[1])
    with closing(wiring.choose(os.environ)) as factory:
        moved = wiring.build(factory).desk.postpone_all(hours)
    print(f"Tickets with a new deadline: {moved}")


if __name__ == "__main__":
    main()
