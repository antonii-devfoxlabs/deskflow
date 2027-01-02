"""The time the desk has for an answer, tested on its own."""

import pytest

from deskflow.deadline import Hours


def test_a_wrong_number_never_becomes_hours() -> None:
    for count in [-2, 0, 73]:
        with pytest.raises(ValueError, match="is not from 1 to 72 hours"):
            Hours(count)


def test_a_right_number_becomes_hours() -> None:
    assert [Hours(count).count for count in [1, 72]] == [1, 72]
