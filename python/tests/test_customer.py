"""The two stand-ins for a customer, tested without a database."""

from typing import Any

import pytest

from deskflow.address import Email
from deskflow.customer import (
    GuardedCustomer,
    LazyCustomer,
    NotAllowed,
    NotLoaded,
)

ADA = {
    "id": 1,
    "name": "Ada",
    "email": Email("ada@example.com"),
    "plan": "business",
}


@pytest.fixture
def loads() -> list[int]:
    """The number of every customer who was loaded."""
    return []


@pytest.fixture
def customer(loads: list[int]) -> LazyCustomer:
    def load(number: int) -> dict[str, Any]:
        loads.append(number)
        return ADA

    return LazyCustomer(1, load)


def test_the_number_is_known_before_the_customer_is_loaded(
    customer: LazyCustomer, loads: list[int]
) -> None:
    assert customer["id"] == 1
    assert loads == []


def test_the_customer_is_loaded_once_at_the_first_look(
    customer: LazyCustomer, loads: list[int]
) -> None:
    assert customer["name"] == "Ada"
    assert customer["email"].text == "ada@example.com"
    assert customer == ADA
    assert loads == [1]


def test_after_a_failed_load_the_next_look_asks_again() -> None:
    busy = True

    def load(number: int) -> dict[str, Any]:
        if busy:
            raise OSError("the disk is busy")
        return ADA

    customer = LazyCustomer(1, load)
    with pytest.raises(NotLoaded, match="customer 1 could not be loaded"):
        customer["name"]
    busy = False
    assert customer["name"] == "Ada"


def test_an_allowed_look_goes_through_the_guard(
    customer: LazyCustomer, loads: list[int]
) -> None:
    guarded = GuardedCustomer(customer, allowed=True)
    assert guarded["id"] == 1
    assert loads == []
    assert guarded == ADA
    assert loads == [1]


def test_a_refused_look_loads_nothing(
    customer: LazyCustomer, loads: list[int]
) -> None:
    guarded = GuardedCustomer(customer, allowed=False)
    assert guarded["id"] == 1
    for field in ["name", "email", "plan"]:
        with pytest.raises(NotAllowed):
            guarded[field]
    assert loads == []
