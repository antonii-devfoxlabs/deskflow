"""The guard in front of any object, tested on two parts in memory."""

import pytest

from deskflow.guard import Guard, NotOpen
from deskflow.memory import MemoryCustomers, MemoryTickets


def test_an_open_name_goes_to_the_real_object() -> None:
    guarded = Guard(MemoryCustomers(), ["get"])
    assert guarded.get("ada@example.com")["name"] == "Ada"


def test_every_other_name_is_refused() -> None:
    guarded = Guard(MemoryTickets(), ["get"])
    for name in ["active", "add", "save", "remove", "clear"]:
        with pytest.raises(NotOpen, match=f"{name} is not open here"):
            getattr(guarded, name)
