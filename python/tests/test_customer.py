"""A customer who is not loaded before somebody looks."""

from typing import Any

import pytest

from deskflow.customer import LazyCustomer

ADA = {
    "id": 1,
    "name": "Ada",
    "email": "ada@example.com",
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
    assert customer["email"] == "ada@example.com"
    assert customer == ADA
    assert loads == [1]
