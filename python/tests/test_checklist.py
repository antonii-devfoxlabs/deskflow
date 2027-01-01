"""The checklist, and the copies that it makes of itself."""

from deskflow.checklist import Checklist


def test_a_step_is_on_the_list_only_once() -> None:
    steps = Checklist(["Say hello", "Ask for the name"])
    steps.add("Say hello")
    assert list(steps) == ["Say hello", "Ask for the name"]


def test_a_clone_has_the_steps_and_the_rule() -> None:
    copy = Checklist(["Say hello", "Ask for the name"]).clone()
    copy.add("Say hello")
    assert list(copy) == ["Say hello", "Ask for the name"]


def test_a_step_for_the_clone_is_not_in_the_original() -> None:
    original = Checklist(["Say hello"])
    original.clone().add("Ask for the name")
    assert list(original) == ["Say hello"]


def test_a_checklist_keeps_a_list_of_its_own() -> None:
    given = ["Say hello"]
    steps = Checklist(given)
    given.append("Ask for the name")
    assert list(steps) == ["Say hello"]
