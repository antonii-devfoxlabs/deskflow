"""Where a ticket is, and what the desk can do with it there."""

from enum import StrEnum
from typing import Any

from deskflow.deadline import Hours
from deskflow.errors import DeskError

type Ticket = dict[str, Any]


class State(StrEnum):
    """A ticket is in exactly one of these states."""

    OPEN = "open"
    IN_PROGRESS = "in progress"
    WAITING = "waiting"
    CLOSED = "closed"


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
