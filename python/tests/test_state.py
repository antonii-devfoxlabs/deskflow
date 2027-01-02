"""The table of moves, tested without a desk."""

import pytest

from deskflow import rules
from deskflow.deadline import SlaDeadline
from deskflow.errors import DeskError
from deskflow.state import (
    MOVES,
    State,
    Step,
    Ticket,
    allowed,
    move,
    shape,
    words,
)

STEPS: list[Step] = [
    "assign",
    "postpone",
    "reply",
    "receive",
    "close",
    "reopen",
    "hold",
]


def ticket(state: State) -> Ticket:
    return {
        "id": 1,
        "reopened": 0,
        "deadline": SlaDeadline(0, 3_600),
        **shape(state, "Grace", "Fast Hosting"),
    }


@pytest.mark.parametrize("state", list(State))
def test_the_words_for_the_page_start_with_the_state(state: State) -> None:
    assert words(ticket(state)).startswith(state)


@pytest.mark.parametrize(
    ("state", "fields"),
    [
        (State.OPEN, {"assignee": None}),
        (State.IN_PROGRESS, {"assignee": "Omar"}),
        (State.WAITING, {"assignee": "Omar"}),
        (State.ON_HOLD, {"assignee": "Omar", "company": "Fast Hosting"}),
        (State.CLOSED, {"assignee": "Omar"}),
    ],
)
def test_a_shape_has_only_the_fields_of_its_state(
    state: State, fields: Ticket
) -> None:
    built = shape(state, "Omar", "Fast Hosting")
    assert built == {"state": state, **fields}


@pytest.mark.parametrize(
    "state", [State.IN_PROGRESS, State.WAITING, State.ON_HOLD]
)
@pytest.mark.parametrize("agent", [None, ""])
def test_three_states_need_an_agent(state: State, agent: str | None) -> None:
    with pytest.raises(DeskError, match=f"is {state} needs an agent"):
        shape(state, agent, "Fast Hosting")


@pytest.mark.parametrize("company", [None, ""])
def test_a_ticket_on_hold_needs_a_company(company: str | None) -> None:
    with pytest.raises(DeskError, match="is on hold needs a company"):
        shape(State.ON_HOLD, "Omar", company)


def test_a_closed_ticket_may_have_no_agent() -> None:
    assert shape(State.CLOSED, None, None)["assignee"] is None


def test_only_two_states_can_be_late() -> None:
    late = [each for each in State if rules.late(ticket(each), now=3_601)]
    assert late == [State.OPEN, State.IN_PROGRESS]


def test_a_step_that_is_not_in_the_row_is_refused() -> None:
    with pytest.raises(DeskError, match="ticket 1 is open"):
        move(ticket(State.OPEN), "reply")
    with pytest.raises(DeskError, match="ticket 1 is waiting for the cust"):
        move(ticket(State.WAITING), "reopen")
    with pytest.raises(DeskError, match="ticket 1 is closed"):
        move(ticket(State.CLOSED), "postpone")


def takes(state: State, step: Step) -> bool:
    try:
        move(ticket(state), step, assignee="Omar", company="Fast Hosting")
    except DeskError:
        return False
    return True


@pytest.mark.parametrize("state", list(State))
def test_a_page_lists_exactly_the_steps_that_the_desk_takes(
    state: State,
) -> None:
    taken = [step for step in STEPS if takes(state, step)]
    assert allowed(ticket(state)) == taken


def test_a_ticket_can_come_to_every_state() -> None:
    found, look_at = {State.OPEN}, [State.OPEN]
    while look_at:
        new = set(MOVES[look_at.pop()].values()) - found
        found |= new
        look_at += new
    assert found == set(State)


def test_a_second_answer_changes_nothing() -> None:
    old = ticket(State.WAITING)
    assert move(old, "reply") == old


def test_nobody_has_a_ticket_that_is_open_again() -> None:
    old = ticket(State.CLOSED)
    assert move(old, "receive") == {
        **old,
        "state": State.OPEN,
        "assignee": None,
        "reopened": 1,
    }


@pytest.mark.parametrize("step", ["assign", "reply", "receive", "close"])
def test_the_company_goes_when_a_ticket_is_not_on_hold_any_more(
    step: Step,
) -> None:
    assert "company" not in move(ticket(State.ON_HOLD), step)


def test_more_time_keeps_the_company() -> None:
    old = ticket(State.ON_HOLD)
    assert move(old, "postpone") == old


def test_a_step_that_needs_an_agent_is_refused_without_one() -> None:
    with pytest.raises(DeskError, match="in progress needs an agent"):
        move(ticket(State.OPEN), "assign")


def test_a_step_gives_back_a_copy() -> None:
    old = ticket(State.OPEN)
    assert move(old, "close")["state"] == State.CLOSED
    assert old["state"] == State.OPEN
