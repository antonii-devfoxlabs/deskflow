"""An agent opens a ticket, and gives their name to ask for more.

`python -m deskflow.look 2`, `python -m deskflow.look 2 customer Omar`
or `python -m deskflow.look 2 greeting Omar`
"""

import os
import sys
from contextlib import closing

from deskflow import desk, screens, wiring


def main() -> None:
    words = sys.argv[1:]
    if len(words) == 1:
        words += ["", ""]
    if len(words) != 3 or words[1] not in ("", "customer", "greeting"):
        sys.exit("Give a number, or also customer or greeting, and a name.")
    number, word, agent = words
    with closing(wiring.choose(os.environ)) as factory:
        app = wiring.build(factory)
        ticket = desk.find(app.tickets, int(number))
        print(screens.page(ticket))
        if word == "customer":
            print(screens.contact(ticket, agent))
        if word == "greeting":
            print(screens.greeting(ticket))


if __name__ == "__main__":
    main()
