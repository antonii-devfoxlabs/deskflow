"""The address of a person, tested on its own."""

import pytest

from deskflow.address import Email


def test_an_address_is_checked_when_it_is_made() -> None:
    assert Email("cleo@example.com").text == "cleo@example.com"
    with pytest.raises(ValueError, match="cleo.example.com is not"):
        Email("cleo.example.com")


def test_a_hidden_address_keeps_its_first_letter() -> None:
    email = Email("cleo@example.com")
    assert email.hidden() == "c***@example.com"
    assert email.text == "cleo@example.com"
