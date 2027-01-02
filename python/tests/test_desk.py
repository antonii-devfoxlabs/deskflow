"""The desk, tested without a database."""

import pytest

from deskflow import rules, screens
from deskflow.address import Email
from deskflow.checklist import Checklist
from deskflow.deadline import Hours
from deskflow.desk import (
    AGENTS,
    Call,
    Desk,
    TicketRepository,
    find,
    find_for,
)
from deskflow.errors import DeskError
from deskflow.memory import FakeMail, MemoryCustomers, MemoryTickets
from deskflow.number import TicketId
from fakes import FakeClock


@pytest.fixture
def tickets() -> TicketRepository:
    return MemoryTickets()


@pytest.fixture
def mail() -> FakeMail:
    return FakeMail()


@pytest.fixture
def clock() -> FakeClock:
    return FakeClock()


@pytest.fixture
def desk(tickets: TicketRepository, mail: FakeMail, clock: FakeClock) -> Desk:
    return Desk(tickets, MemoryCustomers(), mail.send, clock.read)


def refund(desk: Desk) -> int:
    return desk.submit("ada@example.com", "Refund, please", "refund", "high")


def test_a_new_ticket_is_open_and_its_customer_gets_a_message(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    number = refund(desk)
    assert rules.status(find(tickets, number)) == "open"
    assert [(each.to, each.subject) for each in mail.sent] == [
        ("ada@example.com", "Ticket 1: Refund, please")
    ]


def test_an_unknown_address_cannot_open_a_ticket(
    desk: Desk, mail: FakeMail
) -> None:
    with pytest.raises(DeskError, match="nobody@example.com"):
        desk.submit("nobody@example.com", "Hello", "login", "low")
    assert mail.sent == []


def test_a_new_customer_can_open_a_ticket(desk: Desk, mail: FakeMail) -> None:
    desk.signup("Cleo", Email("cleo@example.com"))
    desk.submit("cleo@example.com", "Hello", "login", "low")
    assert mail.sent[-1].to == "cleo@example.com"


def test_a_list_of_calls_fills_a_team_one_by_one(
    desk: Desk, tickets: TicketRepository
) -> None:
    call = Call("ada@example.com", "Hello", "refund", "low", Checklist([]))
    numbers = desk.enter([call] * 4)
    assert [find(tickets, number)["team"] for number in numbers] == [
        "Billing",
        "Billing",
        "Billing",
        "General",
    ]


def test_a_closed_ticket_makes_room_in_its_team(
    desk: Desk, tickets: TicketRepository
) -> None:
    first, _, _ = refund(desk), refund(desk), refund(desk)
    assert find(tickets, refund(desk))["team"] == "General"
    desk.close(first)
    assert find(tickets, refund(desk))["team"] == "Billing"


def test_a_capital_letter_still_finds_the_customer(
    desk: Desk, mail: FakeMail
) -> None:
    desk.submit("Ada@Example.com", "Hello", "login", "low")
    assert mail.sent[-1].to == "ada@example.com"


def test_an_address_is_on_the_list_only_once(desk: Desk) -> None:
    with pytest.raises(DeskError, match="ada@example.com"):
        desk.signup("Another Ada", Email("ada@example.com"))
    with pytest.raises(DeskError, match="ada@example.com"):
        desk.signup("Another Ada", Email("Ada@Example.com"))


def test_a_ticket_gets_the_hours_that_it_was_given(
    desk: Desk, tickets: TicketRepository
) -> None:
    number = refund(desk)
    before = find(tickets, number)["deadline"].due
    desk.postpone(TicketId(number), Hours(3))
    assert find(tickets, number)["deadline"].due == before + 3 * 3_600


def test_every_open_ticket_gets_more_time(
    desk: Desk, tickets: TicketRepository
) -> None:
    first, second = refund(desk), refund(desk)
    before = find(tickets, first)["deadline"].due
    assert desk.postpone_all(Hours(2)) == 2
    for number in [first, second]:
        assert find(tickets, number)["deadline"].due == before + 2 * 3_600


def test_a_misspelt_priority_is_refused(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    with pytest.raises(DeskError, match="urgnt is not one of"):
        desk.submit("ada@example.com", "It is down", "crash", "urgnt")
    assert tickets.active() == []
    assert mail.sent == []


def test_a_missing_ticket_is_refused(
    desk: Desk, tickets: TicketRepository
) -> None:
    with pytest.raises(DeskError, match="no ticket 7"):
        find(tickets, 7)
    with pytest.raises(DeskError, match="no ticket 7"):
        desk.assign(7, "Grace")


def test_an_assigned_ticket_is_in_progress(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    number = refund(desk)
    desk.assign(number, "Grace")
    assert rules.status(find(tickets, number)) == "in progress"
    assert mail.sent[-1].to == "grace@example.com"


def test_only_an_agent_can_take_a_ticket(desk: Desk) -> None:
    number = refund(desk)
    with pytest.raises(DeskError, match="Zoe"):
        desk.assign(number, "Zoe")


def test_a_reply_waits_for_the_customer(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    number = refund(desk)
    desk.assign(number, "Grace")
    desk.reply(number, "It is on its way.")
    assert rules.status(find(tickets, number)) == "waiting for the customer"
    assert mail.sent[-1].to == "ada@example.com"
    assert mail.sent[-1].body == "It is on its way.\n\nGrace"


def test_a_ticket_nobody_has_cannot_be_answered(desk: Desk) -> None:
    number = refund(desk)
    with pytest.raises(DeskError, match="ticket 1 is open"):
        desk.reply(number, "It is on its way.")


def test_closing_tells_the_customer_and_the_agent(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    number = refund(desk)
    desk.assign(number, "Grace")
    mail.sent.clear()
    desk.close(number)
    assert rules.status(find(tickets, number)) == "closed"
    assert [message.to for message in mail.sent] == [
        "ada@example.com",
        "grace@example.com",
    ]


def test_every_agent_reads_about_a_ticket_nobody_has(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    number = refund(desk)
    mail.sent.clear()
    desk.receive(number, "It was order 1042.")
    assert rules.status(find(tickets, number)) == "open"
    assert [message.to for message in mail.sent] == list(AGENTS.values())


def test_only_the_agent_of_a_ticket_reads_about_it(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    number = refund(desk)
    desk.assign(number, "Omar")
    mail.sent.clear()
    desk.receive(number, "It was order 1042.")
    assert rules.status(find(tickets, number)) == "in progress"
    [message] = mail.sent
    assert message.to == "omar@example.com"
    assert message.subject == "Ticket 1: Ada writes"
    assert message.body == "It was order 1042."


def test_a_ticket_that_waits_goes_on_when_the_customer_writes(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    number = refund(desk)
    desk.assign(number, "Grace")
    desk.reply(number, "It is on its way.")
    desk.receive(number, "I have no money yet.")
    assert rules.status(find(tickets, number)) == "in progress"
    assert mail.sent[-1].to == "grace@example.com"


def test_a_closed_ticket_is_open_again_when_the_customer_writes(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    number = refund(desk)
    desk.assign(number, "Grace")
    desk.close(number)
    mail.sent.clear()
    desk.receive(number, "I have no money yet.")
    assert screens.page(find(tickets, number)).splitlines()[2:] == [
        "  agent     nobody yet",
        "  answer    within 4 h",
        "  status    open",
        "  reopened  yes",
        "  you can   assign, postpone, receive, close",
    ]
    assert len(mail.sent) == len(AGENTS)


def test_a_ticket_that_is_twice_on_the_list_is_closed_once(
    desk: Desk, mail: FakeMail
) -> None:
    number = refund(desk)
    mail.sent.clear()
    desk.close_all([TicketId(number), TicketId(number)])
    assert len(mail.sent) == 1


def test_a_closed_ticket_can_be_opened_again(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    number = refund(desk)
    desk.close(number)
    desk.reopen(number, "Grace")
    assert rules.status(find(tickets, number)) == "in progress"
    assert "  reopened  yes" in screens.page(find(tickets, number))
    assert mail.sent[-1].body == "Hello Ada, Grace works on it now."


def test_an_answered_ticket_that_comes_back_needs_an_answer(
    desk: Desk, tickets: TicketRepository, clock: FakeClock
) -> None:
    number = refund(desk)
    desk.assign(number, "Grace")
    desk.reply(number, "It is on its way.")
    desk.close(number)
    desk.reopen(number, "Grace")
    clock.forward(hours=5)
    assert (
        screens.report(tickets, clock.read())
        == "Open tickets\n  Billing: 1, late 1, soon 0"
    )


def test_a_ticket_on_hold_is_not_late(
    desk: Desk, tickets: TicketRepository, clock: FakeClock
) -> None:
    number = refund(desk)
    desk.assign(number, "Grace")
    desk.hold(number, "Fast Hosting")
    clock.forward(hours=5)
    assert rules.status(find(tickets, number)) == "on hold"
    assert (
        screens.report(tickets, clock.read())
        == "Open tickets\n  Billing: 1, late 0, soon 0"
    )


def test_no_ticket_goes_on_hold_without_a_company(
    desk: Desk, tickets: TicketRepository
) -> None:
    number = refund(desk)
    desk.assign(number, "Grace")
    with pytest.raises(DeskError, match="on hold needs a company"):
        desk.hold(number, "")
    assert rules.status(find(tickets, number)) == "in progress"


def test_a_closed_ticket_takes_no_other_step(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    number = refund(desk)
    desk.assign(number, "Grace")
    desk.close(number)
    mail.sent.clear()
    with pytest.raises(DeskError, match="ticket 1 is closed"):
        desk.assign(number, "Omar")
    with pytest.raises(DeskError, match="ticket 1 is closed"):
        desk.reply(number, "Try again.")
    with pytest.raises(DeskError, match="ticket 1 is closed"):
        desk.close(number)
    with pytest.raises(DeskError, match="ticket 1 is closed"):
        desk.postpone(TicketId(number), Hours(3))
    assert rules.status(find(tickets, number)) == "closed"
    assert mail.sent == []


def test_only_a_closed_ticket_can_be_opened_again(
    desk: Desk, mail: FakeMail
) -> None:
    number = refund(desk)
    mail.sent.clear()
    with pytest.raises(DeskError, match="ticket 1 is open"):
        desk.reopen(number, "Grace")
    desk.assign(number, "Grace")
    with pytest.raises(DeskError, match="ticket 1 is in progress"):
        desk.reopen(number, "Grace")
    desk.reply(number, "It is on its way.")
    with pytest.raises(DeskError, match="ticket 1 is waiting"):
        desk.reopen(number, "Grace")
    assert [message.to for message in mail.sent] == [
        "grace@example.com",
        "ada@example.com",
    ]


def test_a_new_agent_starts_work_on_a_ticket_that_waits(
    desk: Desk, tickets: TicketRepository
) -> None:
    number = refund(desk)
    desk.assign(number, "Grace")
    desk.reply(number, "It is on its way.")
    desk.assign(number, "Omar")
    assert rules.status(find(tickets, number)) == "in progress"


def test_an_urgent_message_says_who_the_customer_is(
    desk: Desk, mail: FakeMail
) -> None:
    number = desk.submit("ada@example.com", "It is down", "crash", "urgent")
    desk.assign(number, "Grace")
    assert mail.sent[-1].body == (
        "It is down\nCustomer: Ada, a***@example.com"
    )


def test_the_customer_of_an_urgent_ticket_hears_who_works_on_it(
    desk: Desk, mail: FakeMail
) -> None:
    number = desk.submit("ada@example.com", "It is down", "crash", "urgent")
    mail.sent.clear()
    desk.assign(number, "Grace")
    people = [message.to for message in mail.sent]
    assert people == ["ada@example.com", "grace@example.com"]


def test_only_an_urgent_ticket_makes_an_urgent_message(
    desk: Desk, mail: FakeMail
) -> None:
    calm = refund(desk)
    number = desk.submit("ada@example.com", "It is down", "crash", "urgent")
    desk.assign(calm, "Omar")
    assert not mail.sent[-1].urgent
    desk.assign(number, "Omar")
    assert mail.sent[-1].urgent


def test_the_page_of_a_closed_ticket_has_the_steps_that_are_left(
    desk: Desk, tickets: TicketRepository
) -> None:
    number = refund(desk)
    desk.assign(number, "Grace")
    desk.close(number)
    page = screens.page(find(tickets, number))
    assert page.endswith("\n  you can   receive, reopen")


def test_a_page_shows_a_ticket_nobody_has(
    desk: Desk, tickets: TicketRepository
) -> None:
    ticket = find(tickets, refund(desk))
    assert screens.page(ticket).splitlines() == [
        "Ticket 1: Refund, please",
        "  team      Billing",
        "  agent     nobody yet",
        "  answer    within 4 h",
        "  status    open",
        "  you can   assign, postpone, receive, close",
    ]


def test_the_customer_is_shown_to_the_agent_who_has_the_ticket(
    desk: Desk, tickets: TicketRepository
) -> None:
    number = refund(desk)
    desk.assign(number, "Grace")
    ticket = find_for(tickets, number, "Grace")
    assert screens.contact(ticket) == "  customer  Ada, ada@example.com"


def test_the_report_counts_the_open_tickets(
    desk: Desk, tickets: TicketRepository, clock: FakeClock
) -> None:
    refund(desk)
    desk.close(refund(desk))
    # A vip ticket has one hour, so it is due soon from the start.
    desk.submit("ada@example.com", "Refund, now", "refund", "vip")
    assert (
        screens.report(tickets, clock.read())
        == "Open tickets\n  Billing: 2, late 0, soon 1"
    )


def test_an_empty_desk_has_an_empty_report(
    tickets: TicketRepository, clock: FakeClock
) -> None:
    assert screens.report(tickets, clock.read()) == "Open tickets"


def test_the_poster_lists_the_limits_with_one_number() -> None:
    assert screens.poster().splitlines() == [
        "Answer these first",
        "  A vip ticket: 1 h",
        "  A customer who cannot log in: 4 h",
    ]


WEEKEND = [
    Call(
        "ada@example.com",
        "The invoice is wrong",
        "receipt",
        "normal",
        Checklist([]),
    ),
    Call(
        "ben@example.com", "I cannot log in", "login", "high", Checklist([])
    ),
]


def test_a_list_of_calls_opens_a_ticket_for_each_one(
    desk: Desk, mail: FakeMail
) -> None:
    assert desk.enter(WEEKEND) == [1, 2]
    assert [message.to for message in mail.sent] == [
        "ada@example.com",
        "ben@example.com",
    ]


def test_one_wrong_call_on_the_list_and_nothing_is_saved(
    desk: Desk, tickets: TicketRepository, mail: FakeMail, clock: FakeClock
) -> None:
    typo = Call(
        "bne@example.com", "The app is slow", "slow", "normal", Checklist([])
    )
    with pytest.raises(DeskError, match="bne@example.com"):
        desk.enter([*WEEKEND, typo])
    assert screens.report(tickets, clock.read()) == "Open tickets"
    assert mail.sent == []


def test_every_ticket_gets_the_time_of_its_own_call(
    desk: Desk, tickets: TicketRepository, clock: FakeClock
) -> None:
    first = refund(desk)
    clock.forward(hours=2)
    second = refund(desk)
    assert find(tickets, first)["deadline"].opened == clock.now - 2 * 3_600
    assert find(tickets, second)["deadline"].opened == clock.now


def test_a_ticket_is_due_soon_and_then_late(
    desk: Desk, tickets: TicketRepository, clock: FakeClock
) -> None:
    # A high ticket has four hours.
    refund(desk)
    clock.forward(hours=3)
    assert (
        screens.report(tickets, clock.read())
        == "Open tickets\n  Billing: 1, late 0, soon 1"
    )
    clock.forward(hours=2)
    assert (
        screens.report(tickets, clock.read())
        == "Open tickets\n  Billing: 1, late 1, soon 0"
    )


def test_a_practice_desk_has_its_own_tickets_and_messages(
    desk: Desk, tickets: TicketRepository, mail: FakeMail, clock: FakeClock
) -> None:
    printed = FakeMail()
    practice = Desk(
        MemoryTickets(), MemoryCustomers(), printed.send, clock.read
    )
    practice.assign(refund(practice), "Mia")
    assert [message.to for message in printed.sent] == [
        "ada@example.com",
        "mia@example.com",
    ]
    assert screens.report(tickets, clock.read()) == "Open tickets"
    assert mail.sent == []


def test_a_removed_ticket_is_gone_from_the_desk(
    desk: Desk, tickets: TicketRepository, mail: FakeMail, clock: FakeClock
) -> None:
    refund(desk)
    duplicate = refund(desk)
    mail.sent.clear()
    desk.remove(duplicate)
    with pytest.raises(DeskError, match="there is no ticket 2"):
        find(tickets, duplicate)
    with pytest.raises(DeskError, match="there is no ticket 2"):
        desk.remove(duplicate)
    assert (
        screens.report(tickets, clock.read())
        == "Open tickets\n  Billing: 1, late 0, soon 0"
    )
    assert mail.sent == []


def test_a_little_money_goes_back_at_once(desk: Desk, mail: FakeMail) -> None:
    number = refund(desk)
    mail.sent.clear()
    assert desk.refund(number, 20, "Grace") == "Grace"
    [message] = mail.sent
    assert message.to == "ada@example.com"
    assert message.body == "Hello Ada, you get 20 euros back."


def test_more_money_waits_for_a_yes(desk: Desk, mail: FakeMail) -> None:
    number = refund(desk)
    mail.sent.clear()
    assert desk.refund(number, 120, "Grace") == "Frida"
    [message] = mail.sent
    assert message.to == "frida@example.com"
    assert message.subject == "Ticket 1: 120 euros back?"
    assert message.body == "Refund, please\nGrace asks for your yes."
    assert desk.refund(number, 120, "Frida") == "Frida"
    assert mail.sent[-1].to == "ada@example.com"


def test_a_refund_that_cannot_be_sends_nothing(
    desk: Desk, mail: FakeMail
) -> None:
    number = refund(desk)
    mail.sent.clear()
    with pytest.raises(DeskError, match="nobody at the desk is called Zoe"):
        desk.refund(number, 20, "Zoe")
    with pytest.raises(DeskError, match="starts at 1 euro"):
        desk.refund(number, 0, "Grace")
    with pytest.raises(DeskError, match="nobody at the desk may decide"):
        desk.refund(number, 9_000, "Grace")
    assert mail.sent == []


def test_a_late_ticket_goes_up_hour_by_hour(
    desk: Desk, mail: FakeMail, clock: FakeClock
) -> None:
    desk.assign(refund(desk), "Grace")
    mail.sent.clear()
    clock.forward(hours=4)
    assert desk.escalate() == []
    told = []
    for _ in range(3):
        clock.forward(hours=1)
        told += desk.escalate()
    assert told == [(1, "Frida"), (1, "Theo"), (1, "Theo")]
    first, second, _ = mail.sent
    assert first.to == "frida@example.com"
    assert first.subject == "Ticket 1 is late"
    assert first.body == "Refund, please\nAgent: Grace"
    assert second.to == "theo@example.com"


def test_a_late_ticket_that_nobody_has_goes_up_too(
    desk: Desk, mail: FakeMail, clock: FakeClock
) -> None:
    refund(desk)
    clock.forward(hours=5)
    assert desk.escalate() == [(1, "Frida")]
    assert mail.sent[-1].body == "Refund, please\nAgent: nobody yet"


def test_an_answered_ticket_goes_to_nobody_higher(
    desk: Desk, clock: FakeClock
) -> None:
    number = refund(desk)
    desk.assign(number, "Grace")
    desk.reply(number, "It is on its way.")
    clock.forward(hours=5)
    assert desk.escalate() == []
