"""Who asks whom, tested without a desk."""

import pytest

from deskflow.errors import DeskError
from deskflow.people import PEOPLE


def decides(asks: str, *amounts: int) -> list[str]:
    """Who decides about each of these amounts, if this person asks."""
    return [PEOPLE[asks].decides(euros).name for euros in amounts]


def test_more_money_needs_somebody_higher() -> None:
    names = ["Grace", "Grace", "Frida", "Frida", "Theo", "Theo"]
    assert decides("Grace", 1, 50, 51, 500, 501, 5_000) == names


def test_nobody_asks_a_person_below_them() -> None:
    assert decides("Frida", 20, 500, 501) == ["Frida", "Frida", "Theo"]
    assert decides("Theo", 20, 5_000) == ["Theo", "Theo"]


def test_too_much_money_is_for_nobody_at_the_desk() -> None:
    for asks in ["Grace", "Frida", "Theo"]:
        with pytest.raises(DeskError, match="nobody at the desk may decide"):
            PEOPLE[asks].decides(5_001)


def test_the_later_it_is_the_higher_it_goes() -> None:
    names = [PEOPLE["Grace"].helps(late).name for late in [0, 1, 2, 100]]
    assert names == ["Frida", "Frida", "Theo", "Theo"]


def test_a_late_ticket_never_goes_down() -> None:
    assert PEOPLE["Theo"].helps(0).name == "Theo"


def test_mia_asks_grace_first() -> None:
    names = ["Mia", "Grace", "Grace", "Frida"]
    assert decides("Mia", 20, 21, 50, 51) == names


def test_a_late_ticket_of_mia_goes_past_grace() -> None:
    assert PEOPLE["Mia"].helps(0).name == "Frida"
