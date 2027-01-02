"""The number of a ticket, tested on its own."""

import pytest

from deskflow.number import TicketId


def test_a_wrong_number_never_becomes_the_number_of_a_ticket() -> None:
    for number in [0, -2]:
        with pytest.raises(ValueError, match="is not the number"):
            TicketId(number)


def test_a_right_number_becomes_the_number_of_a_ticket() -> None:
    assert TicketId(2).number == 2


def test_two_with_the_same_number_are_equal() -> None:
    assert TicketId(2) == TicketId(2)
    assert TicketId(2) != TicketId(3)


def test_the_number_is_read_from_a_text() -> None:
    assert TicketId.read("24") == TicketId(24)
    for text in ["24h", "-2", "2.5", "", "0"]:
        with pytest.raises(ValueError, match="is not the number"):
            TicketId.read(text)
