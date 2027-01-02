"""What every team answers about a ticket, tested without a database."""

from deskflow import categories, teams
from deskflow.rules import Facts


def yes(category: str, priority: str, taken: list[str]) -> list[str]:
    """The names of all the teams that can take this ticket."""
    facts = Facts(category, priority, "basic")
    return [team.name for team in teams.CHAIN if team.can_take(facts, taken)]


def test_a_team_can_take_what_it_is_for() -> None:
    assert yes("refund", "normal", []) == ["Billing", "General"]
    assert yes("crash", "normal", []) == ["Technical", "General"]
    assert yes("parking", "normal", []) == ["General"]


def test_an_urgent_ticket_is_for_two_teams_and_general() -> None:
    assert yes("crash", "urgent", []) == ["On call", "Technical", "General"]


def test_a_full_team_says_no() -> None:
    taken = ["Technical"] * 4
    assert yes("crash", "normal", taken[1:]) == ["Technical", "General"]
    assert yes("crash", "normal", taken) == ["General"]


def test_general_is_never_full() -> None:
    assert yes("parking", "low", ["General"] * 1_000) == ["General"]


def test_every_team_with_categories_is_on_the_chain() -> None:
    names = [team.name for team in teams.CHAIN]
    assert [name for name in categories.TEAMS if name not in names] == []
