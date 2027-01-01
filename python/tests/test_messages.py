"""Every person reads the desk's messages on their own channel."""

from typing import Any

from deskflow import messages
from deskflow.memory import MemoryCustomers


def ticket(email: str) -> dict[str, Any]:
    return {
        "id": 1,
        "customer": MemoryCustomers().get(email),
        "subject": "The app is slow",
        "team": "Technical",
        "assignee": "Omar",
    }


def test_ada_reads_the_answer_in_the_chat() -> None:
    message = messages.answered(ticket("ada@example.com"), "Try it now.")
    assert message.channel == "chat"
    assert message.body == (
        "*Ticket 1: The app is slow*\nTry it now.\n\nOmar"
    )


def test_ben_reads_the_answer_on_his_phone() -> None:
    message = messages.answered(ticket("ben@example.com"), "Try it now.")
    assert message.channel == "sms"
    assert message.body == "Ticket 1: The app is slow. Try it now.\n\nOmar"


def test_an_agent_reads_an_email() -> None:
    message = messages.closed(
        ticket("ben@example.com"), to="omar@example.com"
    )
    assert message.channel == "email"
    assert message.body == (
        "The app is slow\n\nDeskflow Ltd, 5 Mill Road, Leeds"
    )


def test_a_long_subject_still_fits_into_one_sms() -> None:
    long = {**ticket("ben@example.com"), "subject": "slow " * 40}
    assert len(messages.opened(long).body) == 160
