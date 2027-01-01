"""Every category that a new ticket can have.

`python -m deskflow.choices`
"""

from deskflow import screens


def main() -> None:
    print(screens.choices())


if __name__ == "__main__":
    main()
