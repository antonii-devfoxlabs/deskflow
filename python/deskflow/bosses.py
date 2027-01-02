"""Who looks after a ticket that nobody answers in time."""


def helper(late: int) -> str:
    """The name of the person who looks after a ticket this late."""
    if late < 2:
        return "Frida"
    return "Theo"
