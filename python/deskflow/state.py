"""Where a ticket is: one answer out of four."""

from enum import StrEnum


class State(StrEnum):
    """A ticket is in exactly one of these states."""

    OPEN = "open"
    IN_PROGRESS = "in progress"
    WAITING = "waiting"
    CLOSED = "closed"
