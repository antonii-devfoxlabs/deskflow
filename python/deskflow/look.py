"""An agent opens a ticket, and gives their name to ask for more.

`python -m deskflow.look 2`, `python -m deskflow.look 2 customer Omar`
or `python -m deskflow.look 2 greeting Omar`
"""

import os
import sys
from contextlib import closing
from typing import Any

from deskflow import desk, screens, wiring
from deskflow.customer import NotAllowed, NotLoaded


def main() -> None:
    words = sys.argv[1:]
    if len(words) == 1:
        words += ["", ""]
    if len(words) != 3 or words[1] not in ("", "customer", "greeting"):
        sys.exit("Give a number, or also customer or greeting, and a name.")
    number, word, agent = words
    with closing(wiring.choose(os.environ)) as factory:
        app = wiring.build(factory)
        ticket = desk.find_for(app.tickets, int(number), agent)
        # Whoever opens a ticket starts work on it.
        app.tickets.save({**ticket, "started": 1})
        print(screens.page(ticket))
        if word:
            print(more(ticket, word))


def more(ticket: dict[str, Any], word: str) -> str:
    """The line that the agent asked for, or why there is none."""
    try:
        if word == "customer":
            return screens.contact(ticket)
        return screens.greeting(ticket)
    except (NotAllowed, NotLoaded) as problem:
        return f"  {word}  {problem}"


if __name__ == "__main__":
    main()
