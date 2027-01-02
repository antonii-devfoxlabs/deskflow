"""An agent puts a new customer on the list.

`python -m deskflow.signup Cleo cleo@example.com`
"""

import os
import sys
from contextlib import closing

from deskflow import wiring


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit("Give the name and the address of the customer.")
    name, email = sys.argv[1:]
    with closing(wiring.choose(os.environ)) as factory:
        wiring.build(factory).desk.signup(name, email)
        print(f"{name} is on the list: {email}")


if __name__ == "__main__":
    main()
