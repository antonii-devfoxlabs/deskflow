"""The number of a ticket, and what the desk can do with one."""

from dataclasses import dataclass


@dataclass(frozen=True)
class TicketId:
    """The number of one ticket. Two of them with one number are equal."""

    number: int

    def __post_init__(self) -> None:
        if self.number < 1:
            raise ValueError(f"{self.number} is not the number of a ticket")
