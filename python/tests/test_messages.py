"""The words of a message, tested without a desk."""

from deskflow import desk, messages
from deskflow.checklist import Checklist
from deskflow.memory import MemoryCustomers
from deskflow.messages import Message


def test_the_customer_reads_who_works_on_an_urgent_ticket() -> None:
    call = desk.Call(
        "ada@example.com", "It is down", "crash", "urgent", Checklist([])
    )
    ticket = {**desk.draft(MemoryCustomers(), call, now=0), "id": 1}
    assert messages.taken(ticket, "Grace") == Message(
        "ada@example.com",
        "Ticket 1: It is down",
        "Hello Ada, Grace works on it now.",
    )
