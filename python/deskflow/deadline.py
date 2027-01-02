"""The time the desk has for an answer."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Hours:
    """Time for an answer: a whole number of hours, from 1 to 72."""

    count: int

    def __post_init__(self) -> None:
        # No rule lets a ticket wait for more than 72 hours.
        if not 1 <= self.count <= 72:
            raise ValueError(f"{self.count} is not from 1 to 72 hours")
