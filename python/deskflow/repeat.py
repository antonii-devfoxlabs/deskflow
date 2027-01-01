"""An agent opens the same ticket for one customer or for many.

The first word is a template, or the number of a ticket to repeat:
`python -m deskflow.repeat password ada@example.com ben@example.com`
"""

import os
import sys
from contextlib import closing

from deskflow import desk, screens, templates, wiring
from deskflow.vendor.mailer import outbox


def main() -> None:
    if len(sys.argv) < 3:
        sys.exit("Give a template or a ticket's number, and the addresses.")
    source, addresses = sys.argv[1], sys.argv[2:]
    with closing(wiring.choose(os.environ)) as factory:
        app = wiring.build(factory)
        if source.isdecimal():
            ticket = desk.find(app.tickets, int(source))
            template = templates.like(ticket)
        else:
            template = templates.find(source)
        calls = [templates.clone(template, address) for address in addresses]
        for number, call in zip(app.desk.enter(calls), calls, strict=True):
            ticket = desk.find(app.tickets, number)
            if ticket["customer"]["plan"] == "business":
                call.steps.append("Call back in an hour")
            print(screens.page(app.tickets, number, call.steps))
        print(f"Emails sent: {len(outbox)}")


if __name__ == "__main__":
    main()
