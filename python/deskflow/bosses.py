"""Who decides, when an agent may not or when nobody answers."""

from deskflow.errors import DeskError

# They get no tickets, so they are not with the agents.
BOSSES = {"Frida": "frida@example.com", "Theo": "theo@example.com"}


def approver(asks: str, euros: int) -> str:
    """The name of the person who may give back this much money."""
    if asks == "Theo":
        if euros <= 5_000:
            return "Theo"
    elif asks == "Frida":
        if euros <= 500:
            return "Frida"
        if euros <= 5_000:
            return "Theo"
    else:
        if euros <= 50:
            return asks
        if euros <= 500:
            return "Frida"
        if euros <= 5_000:
            return "Theo"
    raise DeskError("nobody at the desk may decide this")


def helper(late: int) -> str:
    """The name of the person who looks after a ticket this late."""
    if late < 2:
        return "Frida"
    return "Theo"
