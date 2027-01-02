"""The support desk: a ticket, from the first message to the last."""

from collections.abc import Callable, Mapping
from dataclasses import dataclass
from types import MappingProxyType
from typing import Any, Protocol

from deskflow import messages, people, rules, teams
from deskflow.address import Email
from deskflow.checklist import Checklist
from deskflow.customer import GuardedCustomer
from deskflow.deadline import Hours, SlaDeadline
from deskflow.errors import DeskError
from deskflow.number import TicketId
from deskflow.state import State, move
from deskflow.ways import Way, count

# The whole program shares this list, so nobody may change it. Whoever
# needs another list makes a copy.
AGENTS: Mapping[str, str] = MappingProxyType(
    {
        agent.name: agent.email
        for agent in [people.GRACE, people.OMAR, people.MIA]
    }
)

# Send hands one message over for delivery. If it comes back without an
# error, the message is on its way. If the message is refused, it raises
# NotSent.
Send = Callable[[messages.Message], None]

# Clock answers with the time at this moment, in seconds since 1970.
Clock = Callable[[], int]


class TicketRepository(Protocol):
    """All the tickets of the desk, as if they were in a list.

    The code that uses it does not know where the tickets are kept.
    """

    def get(self, number: int) -> dict[str, Any] | None:
        """One ticket with the customer who sent it, or None.

        It is a copy: a change counts only after save. The customer may
        be loaded at the first look, so look while the storage is open.
        """

    def active(self) -> list[dict[str, Any]]:
        """The tickets the desk still works on, the most urgent first.

        In this list, a ticket has only the number of its customer.
        """

    def add(self, drafts: list[dict[str, Any]]) -> list[int]:
        """Add every new ticket or none, and return their numbers."""

    def save(self, ticket: dict[str, Any]) -> None:
        """Keep a ticket that came from get, as it is now."""

    def remove(self, number: int) -> None:
        """Hide a ticket from get and active; it is not deleted.

        Its number stays taken.
        """


class CustomerRepository(Protocol):
    """All the customers of the desk."""

    def get(self, email: str) -> dict[str, Any] | None:
        """The customer with this address, or None."""

    def add(self, name: str, email: Email) -> None:
        """Add a customer on the basic plan. The address must be new."""


class NotSent(Exception):
    """A message was refused, so it is not on its way."""


@dataclass(frozen=True)
class Call:
    """What a customer asks for, before it is a ticket."""

    email: str
    subject: str
    category: str
    priority: str
    steps: Checklist


class Desk:
    """The steps of a ticket, with the parts that they share.

    A step reads the customer before it saves. Then a customer who cannot
    be loaded stops the step while nothing is changed.
    """

    def __init__(
        self,
        tickets: TicketRepository,
        customers: CustomerRepository,
        send: Send,
        clock: Clock,
    ) -> None:
        self._tickets = tickets
        self._customers = customers
        self._send = send
        self._clock = clock

    def signup(self, name: str, email: Email) -> None:
        """Put a new customer on the list."""
        if self._customers.get(email.text) is not None:
            raise DeskError(f"{email.text} is on the list already")
        self._customers.add(name, email)

    def submit(
        self, email: str, subject: str, category: str, priority: str
    ) -> int:
        """Open a ticket for a customer, and return its number."""
        call = Call(email, subject, category, priority, Checklist([]))
        [number] = self.enter([call])
        return number

    def enter(self, calls: list[Call]) -> list[int]:
        """Open a ticket for every call on a list, or for none of them."""
        now = self._clock()
        taken = [row["team"] for row in self._tickets.active()]
        drafts: list[dict[str, Any]] = []
        for call in calls:
            ticket = draft(self._customers, call, now, taken)
            taken.append(ticket["team"])
            drafts.append(ticket)
        numbers = self._tickets.add(drafts)
        for number in numbers:
            self._send(messages.opened(find(self._tickets, number)))
        return numbers

    def assign(self, number: int, agent: str) -> None:
        """Give a ticket to an agent, who starts work on it.

        If it is urgent, the customer reads at once who works on it.
        """
        if agent not in AGENTS:
            raise DeskError(f"no agent is called {agent}")
        ticket = find(self._tickets, number)
        changed = move(ticket, "assign", assignee=agent)
        message = messages.assigned(ticket, to=AGENTS[agent])
        self._tickets.save(changed)
        if ticket["priority"] == "urgent":
            self._send(messages.taken(ticket, agent))
        self._send(message)

    def distribute(self, away: list[str], way: Way) -> list[tuple[int, str]]:
        """Give each ticket that nobody has to an agent who is at work."""
        at_work = dict(AGENTS)
        for agent in away:
            if agent not in at_work:
                raise DeskError(f"no agent is called {agent}")
            del at_work[agent]
        given: list[tuple[int, str]] = []
        if not at_work:
            return given
        active = self._tickets.active()
        loads = count(active, at_work)
        for row in active:
            if row["assignee"] is None:
                agent = way(loads, len(given))
                self.assign(row["id"], agent)
                given.append((row["id"], agent))
                loads[agent] += 1
        return given

    def postpone(self, ticket: TicketId, hours: Hours) -> None:
        """Give the desk more time to answer a ticket."""
        found = find(self._tickets, ticket.number)
        later = found["deadline"].later(hours)
        self._tickets.save({**move(found, "postpone"), "deadline": later})

    def postpone_all(self, hours: Hours) -> int:
        """Give every open ticket more time; return how many there are."""
        active = self._tickets.active()
        for row in active:
            self.postpone(TicketId(row["id"]), hours)
        return len(active)

    def reply(self, number: int, text: str) -> None:
        """Send the agent's answer; the desk now waits for the customer."""
        ticket = find(self._tickets, number)
        changed = move(ticket, "reply")
        message = messages.answered(ticket, text)
        self._tickets.save(changed)
        self._send(message)

    def receive(self, number: int, text: str) -> None:
        """A customer writes back, and somebody at the desk reads it."""
        ticket = find(self._tickets, number)
        changed = move(ticket, "receive")
        # Nobody has an open ticket yet, so every agent reads the message.
        readers = list(AGENTS.values())
        if changed["assignee"] is not None:
            readers = [AGENTS[changed["assignee"]]]
        notes = [messages.wrote(ticket, text, to=each) for each in readers]
        self._tickets.save(changed)
        for note in notes:
            self._send(note)

    def hold(self, number: int, company: str) -> None:
        """The agent waits for another company, such as the bank."""
        ticket = find(self._tickets, number)
        self._tickets.save(move(ticket, "hold", company=company))

    def close(self, number: int) -> None:
        """Close a ticket, and tell everyone who worked on it."""
        ticket = find(self._tickets, number)
        changed = move(ticket, "close")
        recipients = [ticket["customer"]["email"].text]
        if ticket["assignee"] is not None:
            recipients.append(AGENTS[ticket["assignee"]])
        self._tickets.save(changed)
        for recipient in recipients:
            self._send(messages.closed(ticket, to=recipient))

    def close_all(self, tickets: list[TicketId]) -> list[TicketId]:
        """Close every ticket on a list, and each one only once."""
        done: list[TicketId] = []
        for ticket in tickets:
            if ticket not in done:
                self.close(ticket.number)
                done.append(ticket)
        return done

    def reopen(self, number: int, agent: str) -> None:
        """Open a closed ticket again; this agent works on it now."""
        if agent not in AGENTS:
            raise DeskError(f"no agent is called {agent}")
        ticket = find(self._tickets, number)
        changed = move(ticket, "reopen", assignee=agent)
        message = messages.taken(ticket, agent)
        self._tickets.save(changed)
        self._send(message)

    def refund(self, number: int, euros: int, asks: str) -> str:
        """Give a customer money back, or ask who may say yes to it.

        Return the name of the person who decides.
        """
        person = people.PEOPLE.get(asks)
        if person is None:
            raise DeskError(f"nobody at the desk is called {asks}")
        if euros < 1:
            raise DeskError("money back starts at 1 euro")
        ticket = find(self._tickets, number)
        boss = person.decides(euros)
        if boss is person:
            self._send(messages.refunded(ticket, euros))
        else:
            self._send(messages.asked(ticket, euros, asks, to=boss.email))
        return boss.name

    def escalate(self) -> list[tuple[int, str]]:
        """Tell somebody who can decide more about each late ticket."""
        now = self._clock()
        told: list[tuple[int, str]] = []
        for row in self._tickets.active():
            if rules.late(row, now):
                # A ticket that nobody has starts with Frida.
                agent = people.PEOPLE[row["assignee"] or "Frida"]
                boss = agent.helps(row["deadline"].over(now))
                self._send(messages.overdue(row, to=boss.email))
                told.append((row["id"], boss.name))
        return told

    def remove(self, number: int) -> None:
        """Remove a ticket that was opened by mistake; nobody is told."""
        find(self._tickets, number)
        self._tickets.remove(number)


def draft(
    customers: CustomerRepository, call: Call, now: int, taken: list[str]
) -> dict[str, Any]:
    """A new ticket, opened now; only its number is still missing."""
    email = Email(call.email)
    customer = customers.get(email.text)
    if customer is None:
        raise DeskError(f"no customer has the address {email.text}")
    if call.priority not in rules.PRIORITIES:
        words = ", ".join(rules.PRIORITIES)
        raise DeskError(f"{call.priority} is not one of {words}")
    facts = rules.Facts(call.category, call.priority, customer["plan"])
    return {
        "customer": customer,
        "subject": call.subject,
        "category": call.category,
        "priority": call.priority,
        "team": teams.route(facts, taken),
        "assignee": None,
        "state": State.OPEN,
        "reopened": 0,
        "deadline": SlaDeadline.first(now, Hours(rules.hours(facts))),
    }


def find(tickets: TicketRepository, number: int) -> dict[str, Any]:
    """A ticket, with the customer who sent it."""
    ticket = tickets.get(number)
    if ticket is None:
        raise DeskError(f"there is no ticket {number}")
    return ticket


def find_for(
    tickets: TicketRepository, number: int, agent: str
) -> dict[str, Any]:
    """A ticket for one agent: a guard stands before its customer."""
    ticket = find(tickets, number)
    allowed = rules.may_see(ticket, agent)
    customer = GuardedCustomer(ticket["customer"], allowed)
    return {**ticket, "customer": customer}
