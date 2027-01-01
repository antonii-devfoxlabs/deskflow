"""The questions about a category, asked at every level."""

from deskflow.categories import Group, count, has

PARIS = Group("Paris", ("Montmartre", "Bercy"))
FRANCE = Group("France", (PARIS, "Lyon"))
EUROPE = Group("Europe", (FRANCE, "Malta"))


def test_a_name_has_only_itself() -> None:
    assert has("slow", "slow")
    assert not has("slow", "crash")


def test_a_group_has_its_own_name_and_everything_inside() -> None:
    for name in ["Europe", "Malta", "France", "Lyon", "Paris", "Bercy"]:
        assert has(EUROPE, name), name


def test_a_group_does_not_have_what_is_outside() -> None:
    assert not has(PARIS, "Lyon")
    assert not has(PARIS, "Europe")
    assert not has(EUROPE, "Cairo")


def test_an_empty_group_has_its_own_name() -> None:
    assert has(Group("app", ()), "app")
    assert not has(Group("app", ()), "slow")


def test_a_group_counts_itself_and_everything_inside() -> None:
    assert count("slow") == 1
    assert count(EUROPE) == 7
