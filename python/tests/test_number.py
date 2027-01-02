"""The number of a ticket, tested on its own."""

import pytest

from deskflow.number import TicketId


def test_a_wrong_number_never_becomes_the_number_of_a_ticket() -> None:
    for number in [0, -2]:
        with pytest.raises(ValueError, match="is not the number"):
            TicketId(number)


def test_a_right_number_becomes_the_number_of_a_ticket() -> None:
    assert TicketId(2).number == 2
