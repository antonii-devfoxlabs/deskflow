"""The time the desk has for an answer, tested on its own."""

import pytest

from deskflow.deadline import Hours, SlaDeadline


def test_a_wrong_number_never_becomes_hours() -> None:
    for count in [-2, 0, 73]:
        with pytest.raises(ValueError, match="is not from 1 to 72 hours"):
            Hours(count)


def test_a_right_number_becomes_hours() -> None:
    assert [Hours(count).count for count in [1, 72]] == [1, 72]


def test_an_answer_is_never_due_before_the_ticket_came() -> None:
    for due in [1_000, 999]:
        with pytest.raises(ValueError, match="is not after 1000"):
            SlaDeadline(opened=1_000, due=due)


def test_a_new_ticket_gets_its_first_deadline() -> None:
    assert SlaDeadline.first(1_000, Hours(1)) == SlaDeadline(1_000, 4_600)


def test_a_later_deadline_is_a_new_one() -> None:
    first = SlaDeadline(1_000, 4_600)
    assert first.later(Hours(2)) == SlaDeadline(1_000, 11_800)
    assert first.due == 4_600


def test_a_deadline_counts_only_full_hours() -> None:
    assert SlaDeadline(1_000, 8_199).hours() == 1


def test_hours_are_read_with_their_unit() -> None:
    assert Hours.read("3h") == Hours(3)
    for text in ["3", "h", "2.5h", "3h ", "3 h", "24m"]:
        with pytest.raises(ValueError, match="is not a text such as 3h"):
            Hours.read(text)


def test_a_typed_minus_never_becomes_hours() -> None:
    with pytest.raises(ValueError, match="-2 is not from 1 to 72 hours"):
        Hours.read("-2h")


def test_an_overdue_ticket_counts_only_full_hours() -> None:
    deadline = SlaDeadline(1_000, 4_600)
    assert [deadline.over(now) for now in [4_601, 8_199, 8_200]] == [0, 0, 1]
