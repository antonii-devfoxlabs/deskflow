"""A customer who is loaded at the first look, and only once."""

from collections.abc import Callable, Iterator, Mapping
from typing import Any


class LazyCustomer(Mapping[str, Any]):
    """Stands where a customer stands, and can be read like one.

    It knows the number. For anything else, it loads the customer.
    """

    def __init__(
        self, number: int, load: Callable[[int], dict[str, Any]]
    ) -> None:
        self._number = number
        self._load = load
        self._loaded: dict[str, Any] | None = None

    def __getitem__(self, field: str) -> Any:
        if field == "id":
            return self._number
        return self._customer()[field]

    def __iter__(self) -> Iterator[str]:
        return iter(self._customer())

    def __len__(self) -> int:
        return len(self._customer())

    def _customer(self) -> dict[str, Any]:
        if self._loaded is None:
            self._loaded = self._load(self._number)
        return self._loaded
