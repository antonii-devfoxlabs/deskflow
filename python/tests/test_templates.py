"""The templates, and the copies made from them."""

import pytest

from deskflow import teams, templates
from deskflow.desk import Desk
from deskflow.errors import DeskError
from deskflow.memory import FakeMail, MemoryCustomers, MemoryTickets
from deskflow.rules import Facts
from fakes import FakeClock


def test_a_copy_has_an_address_and_the_template_still_has_none() -> None:
    template = templates.find("password")
    call = templates.clone(template, "ben@example.com")
    assert (call.email, call.category) == ("ben@example.com", "password")
    assert template.email == ""


def test_a_step_for_one_customer_is_in_no_other_copy() -> None:
    template = templates.find("password")
    ada = templates.clone(template, "ada@example.com")
    ben = templates.clone(template, "ben@example.com")
    ada.steps.add("Call back in an hour")
    assert "Call back in an hour" in ada.steps
    assert "Call back in an hour" not in ben.steps
    assert "Call back in an hour" not in template.steps


def test_every_template_goes_to_a_team_that_knows_it() -> None:
    for template in templates.TEMPLATES.values():
        facts = Facts(template.category, template.priority, "basic")
        team = teams.route(facts, [])
        assert team != "General"


def test_a_template_without_an_address_opens_no_ticket() -> None:
    tickets = MemoryTickets()
    desk = Desk(tickets, MemoryCustomers(), FakeMail().send, FakeClock().read)
    with pytest.raises(ValueError, match="not an email address"):
        desk.enter([templates.find("password")])
    assert tickets.active() == []


def test_an_unknown_template_is_refused() -> None:
    with pytest.raises(DeskError, match="pasword"):
        templates.find("pasword")
