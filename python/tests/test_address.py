"""The address of a person, tested on its own."""

from dataclasses import FrozenInstanceError

import pytest

from deskflow.address import Email


def test_a_wrong_text_never_becomes_an_address() -> None:
    wrong = ["cleo.example.com", "Cleo", "cleo@", "@example.com", ""]
    wrong += ["cleo@home@example.com", "cleo @example.com"]
    for text in wrong:
        with pytest.raises(ValueError, match="is not an email address"):
            Email(text)


def test_a_right_text_becomes_an_address() -> None:
    assert Email("cleo@example.com").text == "cleo@example.com"


def test_a_hidden_address_keeps_its_first_letter() -> None:
    email = Email("cleo@example.com")
    assert email.hidden() == "c***@example.com"
    assert email.text == "cleo@example.com"


def test_nobody_can_change_an_address() -> None:
    email = Email("cleo@example.com")
    with pytest.raises(FrozenInstanceError):
        email.text = "ben@example.com"  # type: ignore[misc]
    assert email.text == "cleo@example.com"


def test_two_with_the_same_text_are_equal() -> None:
    assert Email("cleo@example.com") == Email("cleo@example.com")
    assert Email("cleo@example.com") != Email("ben@example.com")


def test_a_capital_letter_makes_no_other_address() -> None:
    loud = Email("Cleo@Example.com")
    assert loud == Email("cleo@example.com")
    assert loud.text == "cleo@example.com"
