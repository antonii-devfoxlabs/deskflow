"""Which team takes a new ticket, tested without a database."""

from deskflow import categories, teams
from deskflow.rules import Facts


def yes(category: str, priority: str, taken: list[str]) -> list[str]:
    """The names of all the teams that can take this ticket."""
    facts = Facts(category, priority, "basic")
    return [team.name for team in teams.CHAIN if team.can_take(facts, taken)]


def first(category: str, priority: str, taken: list[str]) -> str:
    """The name of the team that gets this ticket."""
    return teams.route(Facts(category, priority, "basic"), taken)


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


def test_a_category_goes_to_its_team() -> None:
    assert first("payments", "normal", []) == "Billing"
    assert first("receipt", "normal", []) == "Billing"
    assert first("crash", "normal", []) == "Technical"
    assert first("startup", "normal", []) == "Technical"
    assert first("photo", "normal", []) == "Technical"
    assert first("E7", "normal", []) == "Technical"


def test_an_unknown_category_goes_to_general() -> None:
    assert first("parking", "normal", []) == "General"


def test_an_urgent_ticket_goes_to_the_team_on_call() -> None:
    assert first("refund", "urgent", []) == "On call"


def test_a_ticket_that_a_full_team_knows_goes_to_general() -> None:
    taken = ["Technical"] * 4
    assert first("crash", "high", taken[1:]) == "Technical"
    assert first("crash", "high", taken) == "General"
    assert first("refund", "high", taken) == "Billing"


def test_an_urgent_ticket_goes_on_to_a_team_that_knows_it() -> None:
    taken = ["On call"] * 2
    assert first("crash", "urgent", taken[1:]) == "On call"
    assert first("crash", "urgent", taken) == "Technical"
    assert first("refund", "urgent", taken) == "Billing"
    assert first("parking", "urgent", taken) == "General"


def test_helpers_take_a_password_ticket_when_technical_is_full() -> None:
    technical = ["Technical"] * 4
    helpers = ["Helpers"] * 3
    assert first("password", "high", technical[1:]) == "Technical"
    assert first("password", "high", technical) == "Helpers"
    assert first("crash", "high", technical) == "General"
    assert first("password", "high", technical + helpers) == "General"
