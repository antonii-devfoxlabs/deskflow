"""The number of a ticket, and what the desk can do with one."""

import re
from dataclasses import dataclass


@dataclass(frozen=True)
class TicketId:
    """The number of one ticket. Two with the same number are equal."""

    number: int

    def __post_init__(self) -> None:
        if self.number < 1:
            raise ValueError(f"{self.number} is not the number of a ticket")

    @classmethod
    def read(cls, text: str) -> TicketId:
        """Make the number from a text that somebody typed, such as 24."""
        if re.fullmatch(r"[0-9]+", text) is None:
            raise ValueError(f"{text} is not the number of a ticket")
        return cls(int(text))
