"""Two stand-ins for a customer: one that waits, and one that guards."""

from collections.abc import Callable, Iterator, Mapping
from typing import Any


class NotAllowed(Exception):
    """Whoever looks may not see this customer."""


class NotLoaded(Exception):
    """The customer did not come. The next look asks again."""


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
            try:
                self._loaded = self._load(self._number)
            except Exception as error:
                problem = f"customer {self._number} could not be loaded"
                raise NotLoaded(problem) from error
        return self._loaded


class GuardedCustomer(Mapping[str, Any]):
    """Stands before a customer, and lets nobody look without a yes.

    Everybody may read the number, because a ticket is saved with it.
    """

    def __init__(self, customer: Mapping[str, Any], allowed: bool) -> None:
        self._customer = customer
        self._allowed = allowed

    def __getitem__(self, field: str) -> Any:
        if field == "id":
            return self._customer["id"]
        return self._checked()[field]

    def __iter__(self) -> Iterator[str]:
        return iter(self._checked())

    def __len__(self) -> int:
        return len(self._checked())

    def _checked(self) -> Mapping[str, Any]:
        if not self._allowed:
            raise NotAllowed("you may not see this customer")
        return self._customer
