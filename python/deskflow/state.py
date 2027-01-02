"""Where a ticket is, and what the desk can do with it there."""

from collections.abc import Mapping
from enum import StrEnum
from typing import Any, Literal, TypedDict

from deskflow.errors import DeskError

type Ticket = dict[str, Any]


class State(StrEnum):
    """A ticket is in exactly one of these states."""

    OPEN = "open"
    IN_PROGRESS = "in progress"
    WAITING = "waiting"
    ON_HOLD = "on hold"
    CLOSED = "closed"


type Step = Literal[
    "assign", "postpone", "reply", "receive", "close", "reopen", "hold"
]

# Where each step takes a ticket. A step that is not in the row of a state
# is refused there.
MOVES: Mapping[State, Mapping[Step, State]] = {
    State.OPEN: {
        "assign": State.IN_PROGRESS,
        "postpone": State.OPEN,
        "receive": State.OPEN,
        "close": State.CLOSED,
    },
    State.IN_PROGRESS: {
        "assign": State.IN_PROGRESS,
        "postpone": State.IN_PROGRESS,
        "reply": State.WAITING,
        "receive": State.IN_PROGRESS,
        "close": State.CLOSED,
        "hold": State.ON_HOLD,
    },
    State.WAITING: {
        "assign": State.IN_PROGRESS,
        "postpone": State.WAITING,
        "reply": State.WAITING,
        "receive": State.IN_PROGRESS,
        "close": State.CLOSED,
    },
    State.ON_HOLD: {
        "assign": State.IN_PROGRESS,
        "postpone": State.ON_HOLD,
        "reply": State.WAITING,
        "receive": State.IN_PROGRESS,
        "close": State.CLOSED,
    },
    State.CLOSED: {
        "receive": State.OPEN,
        "reopen": State.IN_PROGRESS,
    },
}

# What a ticket has in each state, besides the fields of every ticket.


class Open(TypedDict):
    state: Literal[State.OPEN]
    assignee: None


class Taken(TypedDict):
    state: Literal[State.IN_PROGRESS, State.WAITING]
    assignee: str


class OnHold(TypedDict):
    state: Literal[State.ON_HOLD]
    assignee: str
    company: str


class Closed(TypedDict):
    state: Literal[State.CLOSED]
    assignee: str | None


type Shape = Open | Taken | OnHold | Closed


def shape(state: State, assignee: str | None, company: str | None) -> Shape:
    """What a ticket has in this state, and nothing else."""
    match state:
        case State.OPEN:
            return {"state": state, "assignee": None}
        case State.IN_PROGRESS | State.WAITING:
            agent = _needed(state, "an agent", assignee)
            return {"state": state, "assignee": agent}
        case State.ON_HOLD:
            return {
                "state": state,
                "assignee": _needed(state, "an agent", assignee),
                "company": _needed(state, "a company", company),
            }
        case State.CLOSED:
            return {"state": state, "assignee": assignee}


def _needed(state: State, what: str, value: str | None) -> str:
    """The value, if there is one. An empty text is no value."""
    if not value:
        raise DeskError(f"a ticket that is {state} needs {what}")
    return value


# The words for the page, where the name of the state says too little.
WORDS = {State.WAITING: "waiting for the customer"}

# In these states, the customer waits for the desk.
TO_ANSWER = {State.OPEN, State.IN_PROGRESS}


def words(ticket: Ticket) -> str:
    """The state of a ticket, in the words of the page."""
    state: State = ticket["state"]
    return WORDS.get(state, state)


def allowed(ticket: Ticket) -> list[Step]:
    """Every step that this ticket can take now."""
    return list(MOVES[ticket["state"]])


def move(
    ticket: Ticket,
    step: Step,
    *,
    assignee: str | None = None,
    company: str | None = None,
) -> Ticket:
    """A copy of the ticket after this step, if its state allows the step.

    Some steps bring a new agent or a company with them.
    """
    before = ticket["state"]
    after = MOVES[before].get(step)
    if after is None:
        raise DeskError(f"ticket {ticket['id']} is {words(ticket)}")
    changed = {**ticket}
    old = changed.pop("company", None)
    if before == State.CLOSED:
        changed["reopened"] = 1
    agent = assignee or ticket["assignee"]
    return {**changed, **shape(after, agent, company or old)}
