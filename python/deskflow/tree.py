"""What can stand in the list of categories, and what it must answer."""

from collections.abc import Iterator
from dataclasses import dataclass
from typing import Protocol


class Category(Protocol):
    """Anything that can stand in the list of categories."""

    def has(self, name: str) -> bool:
        """Is it the name of this category, or of one inside it?"""

    def lines(self) -> list[str]:
        """What an agent reads, one line for each category."""

    def __iter__(self) -> Iterator[str]:
        """The names an agent can choose, one after the other."""


@dataclass(frozen=True)
class Single:
    """One category, with nothing inside it."""

    name: str

    def has(self, name: str) -> bool:
        return name == self.name

    def lines(self) -> list[str]:
        return [self.name]

    def __iter__(self) -> Iterator[str]:
        yield self.name


@dataclass(frozen=True)
class Retired:
    """Nobody chooses it any more, but old tickets still have it."""

    name: str

    def has(self, name: str) -> bool:
        return name == self.name

    def lines(self) -> list[str]:
        return []

    def __iter__(self) -> Iterator[str]:
        return iter(())


@dataclass(frozen=True)
class Group:
    """A category with more categories inside it."""

    name: str
    inside: tuple[Category, ...]

    def has(self, name: str) -> bool:
        return name == self.name or any(
            part.has(name) for part in self.inside
        )

    def lines(self) -> list[str]:
        lines = [self.name]
        for part in self.inside:
            lines.extend(f"  {line}" for line in part.lines())
        return lines

    def __iter__(self) -> Iterator[str]:
        yield self.name
        for part in self.inside:
            yield from part


@dataclass(frozen=True)
class Codes:
    """The error codes of the app: a letter and a number, from 1 up."""

    letter: str
    last: int

    def has(self, name: str) -> bool:
        numbers = range(1, self.last + 1)
        return name in [f"{self.letter}{number}" for number in numbers]

    def lines(self) -> list[str]:
        return [f"{self.letter}1 to {self.letter}{self.last}"]

    def __iter__(self) -> Iterator[str]:
        for number in range(1, self.last + 1):
            yield f"{self.letter}{number}"
