"""What can stand in the list of categories, and what it must answer."""

from dataclasses import dataclass
from typing import Protocol


class Category(Protocol):
    """Anything that can stand in the list of categories."""

    def has(self, name: str) -> bool:
        """Is it the name of this category, or of one inside it?"""

    def count(self) -> int:
        """How many categories can an agent choose here?"""

    def lines(self) -> list[str]:
        """What an agent reads, one line for each category."""


@dataclass(frozen=True)
class Single:
    """One category, with nothing inside it."""

    name: str

    def has(self, name: str) -> bool:
        return name == self.name

    def count(self) -> int:
        return 1

    def lines(self) -> list[str]:
        return [self.name]


@dataclass(frozen=True)
class Retired:
    """Nobody chooses it any more, but old tickets still have it."""

    name: str

    def has(self, name: str) -> bool:
        return name == self.name

    def count(self) -> int:
        return 0

    def lines(self) -> list[str]:
        return []


@dataclass(frozen=True)
class Group:
    """A category with more categories inside it."""

    name: str
    inside: tuple[Category, ...]

    def has(self, name: str) -> bool:
        return name == self.name or any(
            part.has(name) for part in self.inside
        )

    def count(self) -> int:
        return 1 + sum(part.count() for part in self.inside)

    def lines(self) -> list[str]:
        lines = [self.name]
        for part in self.inside:
            lines.extend(f"  {line}" for line in part.lines())
        return lines


@dataclass(frozen=True)
class Codes:
    """The error codes of the app: a letter and a number, from 1 up."""

    letter: str
    last: int

    def has(self, name: str) -> bool:
        numbers = range(1, self.last + 1)
        return name in [f"{self.letter}{number}" for number in numbers]

    def count(self) -> int:
        return self.last

    def lines(self) -> list[str]:
        return [f"{self.letter}1 to {self.letter}{self.last}"]
