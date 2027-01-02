"""The report's words, tested without a database."""

from typing import Any

from deskflow import screens
from deskflow.deadline import SlaDeadline
from deskflow.state import State


def ticket(team: str, due: int, state: State = State.OPEN) -> dict[str, Any]:
    deadline = SlaDeadline(opened=0, due=due)
    return {
        "team": team,
        "deadline": deadline,
        "state": state,
    }


def test_the_summary_counts_by_team() -> None:
    tickets = [
        ticket("Technical", due=2_000),
        ticket("Billing", due=999),
        ticket("Billing", due=999, state=State.WAITING),
    ]
    assert screens.summary(tickets, now=1_000).splitlines() == [
        "Open tickets",
        "  Billing: 2, late 1, soon 0",
        "  Technical: 1, late 0, soon 1",
    ]


def test_an_agent_reads_every_category_under_its_team() -> None:
    lines = screens.choices().splitlines()
    start = lines.index("  Technical: 19")
    assert lines[:4] == [
        "Categories",
        "  Billing: 5",
        "    payments",
        "      refund",
    ]
    assert lines[start + 4 : start + 7] == [
        "    app",
        "      crash",
        "        startup",
    ]


def test_an_agent_does_not_read_a_retired_category() -> None:
    assert "receipt" not in screens.choices()


def test_the_overview_has_the_tickets_of_every_category() -> None:
    tickets = [{"category": "slow"}, {"category": "slow"}]
    lines = screens.overview(tickets).splitlines()
    assert lines[:2] == ["Open tickets by category", "  Billing"]
    assert "    slow      2" in lines
    assert "    login     0" in lines


def test_the_overview_counts_a_ticket_with_the_name_of_a_group() -> None:
    lines = screens.overview([{"category": "crash"}]).splitlines()
    assert "    crash     1" in lines


def test_the_overview_ends_with_the_crashes_that_have_no_ticket() -> None:
    tickets = [{"category": name} for name in ["crash", "photo", "slow"]]
    last = screens.overview(tickets).splitlines()[-1]
    assert last == "  Crashes without a ticket: startup, upload, video"
