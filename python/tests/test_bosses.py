"""Who decides, tested without a desk."""

import pytest

from deskflow import bosses
from deskflow.errors import DeskError


def decides(asks: str, *amounts: int) -> list[str]:
    """Who decides about each of these amounts, if this person asks."""
    return [bosses.approver(asks, euros) for euros in amounts]


def test_more_money_needs_somebody_higher() -> None:
    names = ["Grace", "Grace", "Frida", "Frida", "Theo", "Theo"]
    assert decides("Grace", 1, 50, 51, 500, 501, 5_000) == names


def test_nobody_asks_a_person_below_them() -> None:
    assert decides("Frida", 20, 500, 501) == ["Frida", "Frida", "Theo"]
    assert decides("Theo", 20, 5_000) == ["Theo", "Theo"]


def test_too_much_money_is_for_nobody_at_the_desk() -> None:
    for asks in ["Grace", "Frida", "Theo"]:
        with pytest.raises(DeskError, match="nobody at the desk may decide"):
            bosses.approver(asks, 5_001)


def test_the_later_it_is_the_higher_it_goes() -> None:
    names = [bosses.helper(late) for late in [0, 1, 2, 100]]
    assert names == ["Frida", "Frida", "Theo", "Theo"]
