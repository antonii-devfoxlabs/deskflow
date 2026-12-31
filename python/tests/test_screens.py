"""The report's words, tested without a database."""

from typing import Any

from deskflow import screens


def ticket(team: str, due: int, waiting: int = 0) -> dict[str, Any]:
    return {"team": team, "due": due, "waiting": waiting, "closed": 0}


def test_the_summary_counts_by_team() -> None:
    tickets = [
        ticket("Technical", due=2_000),
        ticket("Billing", due=999),
        ticket("Billing", due=999, waiting=1),
    ]
    assert screens.summary(tickets, now=1_000).splitlines() == [
        "Open tickets",
        "  Billing: 2, late 1, soon 0",
        "  Technical: 1, late 0, soon 1",
    ]
