"""The desk's rules, tested without a database."""

from typing import Any

from deskflow import rules
from deskflow.deadline import SlaDeadline
from deskflow.state import State


def within(
    priority: str, plan: str = "basic", category: str = "refund"
) -> int:
    return rules.hours(rules.Facts(category, priority, plan))


def test_a_category_goes_to_its_team() -> None:
    assert rules.route("payments", "normal", []) == "Billing"
    assert rules.route("receipt", "normal", []) == "Billing"
    assert rules.route("crash", "normal", []) == "Technical"
    assert rules.route("startup", "normal", []) == "Technical"
    assert rules.route("photo", "normal", []) == "Technical"
    assert rules.route("E7", "normal", []) == "Technical"


def test_an_unknown_category_goes_to_general() -> None:
    assert rules.route("parking", "normal", []) == "General"


def test_an_urgent_ticket_goes_to_the_team_on_call() -> None:
    assert rules.route("refund", "urgent", []) == "On call"


def test_a_full_team_gets_no_new_ticket() -> None:
    taken = ["Technical"] * 4
    assert rules.route("crash", "high", taken[1:]) == "Technical"
    assert rules.route("crash", "high", taken) == "General"
    assert rules.route("refund", "high", taken) == "Billing"


def test_when_on_call_is_full_an_urgent_ticket_goes_to_general() -> None:
    taken = ["On call"] * 2
    assert rules.route("crash", "urgent", taken[1:]) == "On call"
    assert rules.route("crash", "urgent", taken) == "General"


def test_priority_and_plan_set_the_hours_to_answer() -> None:
    priorities = ["urgent", "high", "normal", "low"]
    assert [within(name) for name in priorities] == [2, 8, 24, 72]
    assert [within(name, plan="business") for name in priorities] == [
        1,
        4,
        12,
        36,
    ]


def test_a_vip_ticket_waits_one_hour_on_every_plan() -> None:
    assert within("vip") == 1
    assert within("vip", plan="business") == 1


def test_a_customer_who_cannot_log_in_waits_four_hours_at_most() -> None:
    assert within("low", category="login") == 4
    assert within("urgent", category="password") == 2


def test_a_crash_halves_the_usual_time_on_every_plan() -> None:
    assert within("normal", category="crash") == 12
    assert within("normal", plan="business", category="crash") == 12


def test_everything_inside_crash_halves_the_usual_time() -> None:
    assert within("high", category="startup") == 4
    assert within("high", category="photo") == 4
    assert within("high", category="app") == 8


def test_every_limit_keeps_the_contract() -> None:
    every_kind = [
        rules.Facts(category, priority, plan)
        for category in ["refund", "login", "crash", "parking"]
        for priority in ["urgent", "high", "normal", "low", "vip", "soon"]
        for plan in ["basic", "business"]
    ]
    for limit in rules.LIMITS:
        for facts in every_kind:
            answer = limit(facts)
            assert answer is None or answer > 0, facts


def test_only_the_agent_who_has_the_ticket_may_see_the_customer() -> None:
    assert rules.may_see({"assignee": "Omar"}, "Omar")
    assert not rules.may_see({"assignee": "Omar"}, "Mia")
    assert not rules.may_see({"assignee": None}, "Mia")
    assert not rules.may_see({"assignee": None}, "")


def due_at(due: int, state: State = State.OPEN) -> dict[str, Any]:
    deadline = SlaDeadline(opened=0, due=due)
    return {"deadline": deadline, "state": state}


def test_a_ticket_is_late_after_its_deadline() -> None:
    assert not rules.late(due_at(1_000), now=1_000)
    assert rules.late(due_at(1_000), now=1_001)


def test_an_answered_or_closed_ticket_is_never_late() -> None:
    assert not rules.late(due_at(1_000, State.WAITING), now=1_001)
    assert not rules.late(due_at(1_000, State.CLOSED), now=1_001)


def test_soon_means_within_the_next_hour() -> None:
    deadlines = [999, 1_000, 4_600, 4_601]
    assert [rules.soon(due_at(due), now=1_000) for due in deadlines] == [
        False,
        True,
        True,
        False,
    ]
