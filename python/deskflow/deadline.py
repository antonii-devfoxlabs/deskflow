"""The time the desk has for an answer."""

import re
from dataclasses import dataclass

# The desk keeps every time in seconds. This is one hour.
HOUR = 3_600


@dataclass(frozen=True)
class Hours:
    """Time for an answer: a whole number of hours, from 1 to 72."""

    count: int

    def __post_init__(self) -> None:
        # No rule lets a ticket wait for more than 72 hours.
        if not 1 <= self.count <= 72:
            raise ValueError(f"{self.count} is not from 1 to 72 hours")

    @classmethod
    def read(cls, text: str) -> Hours:
        """Make the hours from a text that somebody typed, such as 3h."""
        if re.fullmatch(r"-?[0-9]+h", text) is None:
            raise ValueError(f"{text} is not a text such as 3h")
        return cls(int(text.removesuffix("h")))


@dataclass(frozen=True)
class SlaDeadline:
    """When a ticket came, and when the desk must answer it at last.

    SLA is short for service level agreement: the time that the desk
    promises to its customers. Both times are in seconds since 1970.
    """

    opened: int
    due: int

    def __post_init__(self) -> None:
        if self.due <= self.opened:
            raise ValueError(f"due {self.due} is not after {self.opened}")

    @classmethod
    def first(cls, opened: int, hours: Hours) -> SlaDeadline:
        """The deadline of a new ticket."""
        return cls(opened, opened + hours.count * HOUR)

    def later(self, hours: Hours) -> SlaDeadline:
        """A new deadline, this many hours after this one."""
        return SlaDeadline(self.opened, self.due + hours.count * HOUR)

    def hours(self) -> int:
        """The full hours from the first message to the deadline."""
        return (self.due - self.opened) // HOUR

    def over(self, now: int) -> int:
        """The full hours from the deadline to this moment."""
        return (now - self.due) // HOUR
