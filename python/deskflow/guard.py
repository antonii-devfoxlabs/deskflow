"""A stand-in for any object, which hands on only the open names."""

from collections.abc import Collection
from typing import Any


class NotOpen(AttributeError):
    """The program asked for a name that is not on the list."""


class Guard:
    """Stands in front of an object. The list says what is open."""

    def __init__(self, real: object, names: Collection[str]) -> None:
        self._real = real
        self._names = names

    def __getattr__(self, name: str) -> Any:
        if name not in self._names:
            raise NotOpen(f"{name} is not open here")
        return getattr(self._real, name)
