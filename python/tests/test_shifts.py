"""Who is at work, and who gets the tickets that nobody has."""

import pytest

from deskflow import morning
from deskflow.desk import Desk, TicketRepository
from deskflow.memory import FakeMail, MemoryCustomers, MemoryTickets
from deskflow.ways import fewest, turns
from fakes import FakeClock


@pytest.fixture
def tickets() -> TicketRepository:
    return MemoryTickets()


@pytest.fixture
def mail() -> FakeMail:
    return FakeMail()


@pytest.fixture
def desk(tickets: TicketRepository, mail: FakeMail) -> Desk:
    return Desk(tickets, MemoryCustomers(), mail.send, FakeClock().read)


def refund(desk: Desk) -> int:
    return desk.submit("ada@example.com", "Refund, please", "refund", "high")


def test_the_agents_get_the_tickets_in_turn(desk: Desk) -> None:
    for _ in range(4):
        refund(desk)
    desk.assign(2, "Mia")
    assert desk.distribute(away=[], way=turns) == [
        (1, "Grace"),
        (3, "Omar"),
        (4, "Mia"),
    ]


def test_an_agent_who_is_away_gets_no_new_ticket(desk: Desk) -> None:
    for _ in range(3):
        refund(desk)
    assert desk.distribute(away=["Mia"], way=turns) == [
        (1, "Grace"),
        (2, "Omar"),
        (3, "Grace"),
    ]


def test_an_agent_who_is_away_still_gets_the_morning_list(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    desk.assign(refund(desk), "Omar")
    desk.distribute(away=["Omar"], way=turns)
    mail.sent.clear()
    morning.remind(tickets, mail.send)
    assert [message.to for message in mail.sent] == ["omar@example.com"]


def test_if_nobody_is_at_work_the_tickets_wait(desk: Desk) -> None:
    refund(desk)
    assert desk.distribute(away=["Grace", "Omar", "Mia"], way=turns) == []


def test_in_turn_means_the_whole_list(desk: Desk) -> None:
    for _ in range(7):
        refund(desk)
    desk.assign(1, "Omar")
    desk.assign(2, "Omar")
    assert desk.distribute(away=[], way=turns) == [
        (3, "Grace"),
        (4, "Omar"),
        (5, "Mia"),
        (6, "Grace"),
        (7, "Omar"),
    ]


def test_the_fewest_counts_from_the_first_ticket(desk: Desk) -> None:
    for _ in range(7):
        refund(desk)
    desk.assign(1, "Omar")
    desk.assign(2, "Omar")
    assert desk.distribute(away=[], way=fewest) == [
        (3, "Grace"),
        (4, "Mia"),
        (5, "Grace"),
        (6, "Mia"),
        (7, "Grace"),
    ]


def test_the_agent_with_the_fewest_tickets_is_next() -> None:
    assert fewest({"Grace": 2, "Omar": 3, "Mia": 1}, 0) == "Mia"


def test_if_two_have_the_fewest_the_first_one_is_next() -> None:
    assert fewest({"Grace": 2, "Omar": 1, "Mia": 1}, 0) == "Omar"
