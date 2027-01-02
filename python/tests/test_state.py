"""Each state answers for itself, tested without a desk."""

from collections.abc import Callable

import pytest

from deskflow.deadline import Hours, SlaDeadline
from deskflow.errors import DeskError
from deskflow.state import (
    State,
    Step,
    Ticket,
    TicketState,
    move,
    state_of,
    words,
)

ACTIVE = [State.OPEN, State.IN_PROGRESS, State.WAITING]


def ticket(state: State) -> Ticket:
    return {"id": 1, "state": state, "deadline": SlaDeadline(0, 3_600)}


@pytest.mark.parametrize("state", list(State))
def test_every_state_has_an_object(state: State) -> None:
    assert state_of(ticket(state)).words.startswith(state)


def test_only_two_states_need_an_answer() -> None:
    need = [each for each in State if state_of(ticket(each)).needs_answer]
    assert need == [State.OPEN, State.IN_PROGRESS]


def test_a_state_refuses_every_step_that_it_does_not_allow() -> None:
    class Lost(TicketState):
        words = "lost"

    lost, old = Lost(), ticket(State.OPEN)
    for step in [
        lambda: lost.assign(old, "Grace"),
        lambda: lost.postpone(old, Hours(1)),
        lambda: lost.reply(old),
        lambda: lost.receive(old),
        lambda: lost.close(old),
        lambda: lost.reopen(old, "Grace"),
    ]:
        with pytest.raises(DeskError, match="ticket 1 is lost"):
            step()


@pytest.mark.parametrize("state", ACTIVE)
def test_more_time_moves_the_deadline_and_not_the_state(
    state: State,
) -> None:
    old = ticket(state)
    later = state_of(old).postpone(old, Hours(2))
    assert later == {**old, "deadline": SlaDeadline(0, 3 * 3_600)}


def test_a_closed_ticket_gets_no_more_time() -> None:
    old = ticket(State.CLOSED)
    with pytest.raises(DeskError, match="ticket 1 is closed"):
        state_of(old).postpone(old, Hours(2))


OLD: dict[Step, Callable[[Ticket], Ticket]] = {
    "assign": lambda old: state_of(old).assign(old, "Grace"),
    "postpone": lambda old: state_of(old).postpone(old, Hours(2)),
    "reply": lambda old: state_of(old).reply(old),
    "receive": lambda old: state_of(old).receive(old),
    "close": lambda old: state_of(old).close(old),
    "reopen": lambda old: state_of(old).reopen(old, "Grace"),
}


def result(step: Callable[[], Ticket]) -> tuple[State, int] | str:
    """The new state and if the ticket came back, or the words of the no."""
    try:
        changed = step()
    except DeskError as problem:
        return str(problem)
    return changed["state"], changed["reopened"]


@pytest.mark.parametrize("step", OLD)
@pytest.mark.parametrize("state", list(State))
def test_the_table_and_the_object_say_the_same(
    state: State, step: Step
) -> None:
    old = {**ticket(state), "reopened": 0}
    assert result(lambda: move(old, step)) == result(lambda: OLD[step](old))
    assert words(old) == state_of(old).words


def test_a_second_answer_changes_nothing() -> None:
    old = ticket(State.WAITING)
    assert state_of(old).reply(old) == old


def test_a_step_gives_back_a_copy() -> None:
    old = ticket(State.OPEN)
    assert state_of(old).close(old)["state"] == State.CLOSED
    assert old["state"] == State.OPEN
