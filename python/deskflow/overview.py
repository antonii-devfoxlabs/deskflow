"""How many open tickets each category has.

`python -m deskflow.overview`
"""

import os
from contextlib import closing

from deskflow import screens, wiring


def main() -> None:
    with closing(wiring.choose(os.environ)) as factory:
        app = wiring.build(factory)
        print(screens.overview(app.tickets.active()))


if __name__ == "__main__":
    main()
