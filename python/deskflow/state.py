"""Where a ticket is, and what the desk can do with it there."""

from collections.abc import Mapping
from enum import StrEnum
from typing import Any, Literal

from deskflow.deadline import Hours
from deskflow.errors import DeskError

type Ticket = dict[str, Any]


class State(StrEnum):
    """A ticket is in exactly one of these states."""

    OPEN = "open"
    IN_PROGRESS = "in progress"
    WAITING = "waiting"
    CLOSED = "closed"


type Step = Literal[
    "assign", "postpone", "reply", "receive", "close", "reopen"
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
    },
    State.WAITING: {
        "assign": State.IN_PROGRESS,
        "postpone": State.WAITING,
        "reply": State.WAITING,
        "receive": State.IN_PROGRESS,
        "close": State.CLOSED,
    },
    State.CLOSED: {
        "receive": State.OPEN,
        "reopen": State.IN_PROGRESS,
    },
}

# The words for the page, where the name of the state says too little.
WORDS = {State.WAITING: "waiting for the customer"}


def words(ticket: Ticket) -> str:
    """The state of a ticket, in the words of the page."""
    state: State = ticket["state"]
    return WORDS.get(state, state)


def move(ticket: Ticket, step: Step) -> Ticket:
    """A copy of the ticket after this step, if its state allows the step."""
    before = ticket["state"]
    after = MOVES[before].get(step)
    if after is None:
        raise DeskError(f"ticket {ticket['id']} is {words(ticket)}")
    changed = {**ticket, "state": after}
    if after == State.OPEN:
        changed["assignee"] = None  # nobody has an open ticket
    if before == State.CLOSED:
        changed["reopened"] = 1
    return changed


class TicketState:
    """One state of a ticket. It has an answer for every step.

    A step gets the ticket, and gives back a changed copy. Here, every
    step is refused. So a state must allow each of its steps itself.
    """

    words: str
    needs_answer = False

    def assign(self, ticket: Ticket, agent: str) -> Ticket:
        raise self._refused(ticket)

    def postpone(self, ticket: Ticket, hours: Hours) -> Ticket:
        raise self._refused(ticket)

    def reply(self, ticket: Ticket) -> Ticket:
        raise self._refused(ticket)

    def receive(self, ticket: Ticket) -> Ticket:
        raise self._refused(ticket)

    def close(self, ticket: Ticket) -> Ticket:
        raise self._refused(ticket)

    def reopen(self, ticket: Ticket, agent: str) -> Ticket:
        raise self._refused(ticket)

    def _refused(self, ticket: Ticket) -> DeskError:
        return DeskError(f"ticket {ticket['id']} is {self.words}")


class Active(TicketState):
    """What open, in progress and waiting have in common."""

    def assign(self, ticket: Ticket, agent: str) -> Ticket:
        return {**ticket, "assignee": agent, "state": State.IN_PROGRESS}

    def postpone(self, ticket: Ticket, hours: Hours) -> Ticket:
        return {**ticket, "deadline": ticket["deadline"].later(hours)}

    def close(self, ticket: Ticket) -> Ticket:
        return {**ticket, "state": State.CLOSED}


class Open(Active):
    """Nobody has the ticket yet."""

    words = "open"
    needs_answer = True

    def receive(self, ticket: Ticket) -> Ticket:
        return ticket


class InProgress(Active):
    """An agent works on the ticket."""

    words = "in progress"
    needs_answer = True

    def reply(self, ticket: Ticket) -> Ticket:
        return {**ticket, "state": State.WAITING}

    def receive(self, ticket: Ticket) -> Ticket:
        return ticket


class Waiting(Active):
    """The agent has answered, and now it is the customer's turn."""

    words = "waiting for the customer"

    def reply(self, ticket: Ticket) -> Ticket:
        return ticket

    def receive(self, ticket: Ticket) -> Ticket:
        return {**ticket, "state": State.IN_PROGRESS}


class Closed(TicketState):
    """The work is done. Only a new message or an agent changes that."""

    words = "closed"

    def receive(self, ticket: Ticket) -> Ticket:
        return {
            **ticket,
            "assignee": None,
            "state": State.OPEN,
            "reopened": 1,
        }

    def reopen(self, ticket: Ticket, agent: str) -> Ticket:
        return {
            **ticket,
            "assignee": agent,
            "state": State.IN_PROGRESS,
            "reopened": 1,
        }


# The objects keep nothing, so one for each state is enough.
OBJECTS = {
    State.OPEN: Open(),
    State.IN_PROGRESS: InProgress(),
    State.WAITING: Waiting(),
    State.CLOSED: Closed(),
}


def state_of(ticket: Ticket) -> TicketState:
    """The object that knows what this ticket allows now."""
    return OBJECTS[ticket["state"]]
