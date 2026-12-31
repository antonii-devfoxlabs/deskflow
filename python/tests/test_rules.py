"""The desk's rules, tested without a database."""

from deskflow import rules


def within(
    priority: str, plan: str = "basic", category: str = "refund"
) -> int:
    return rules.hours(rules.Facts(category, priority, plan))


def test_a_category_goes_to_its_team() -> None:
    assert rules.route("payments", "normal") == "Billing"
    assert rules.route("crash", "normal") == "Technical"


def test_an_unknown_category_goes_to_general() -> None:
    assert rules.route("parking", "normal") == "General"


def test_an_urgent_ticket_goes_to_the_team_on_call() -> None:
    assert rules.route("refund", "urgent") == "On call"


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
