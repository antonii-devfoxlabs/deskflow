"""Every kind of category answers the same three questions."""

from deskflow.tree import Group, Retired, Single

PARIS = Group("Paris", (Single("Montmartre"), Single("Bercy")))
FRANCE = Group("France", (PARIS, Single("Lyon"), Retired("Gaul")))
EUROPE = Group("Europe", (FRANCE, Single("Malta")))


def test_a_single_category_has_only_itself() -> None:
    slow = Single("slow")
    assert slow.has("slow")
    assert not slow.has("crash")
    assert slow.count() == 1
    assert slow.lines() == ["slow"]


def test_a_retired_category_is_found_but_not_offered() -> None:
    gaul = Retired("Gaul")
    assert gaul.has("Gaul")
    assert gaul.count() == 0
    assert gaul.lines() == []


def test_a_group_has_its_own_name_and_everything_inside() -> None:
    for name in ["Europe", "Malta", "France", "Lyon", "Gaul", "Bercy"]:
        assert EUROPE.has(name), name


def test_a_group_does_not_have_what_is_outside() -> None:
    assert not PARIS.has("Lyon")
    assert not PARIS.has("Europe")
    assert not EUROPE.has("Cairo")


def test_a_group_counts_itself_and_everything_inside() -> None:
    assert PARIS.count() == 3
    assert EUROPE.count() == 7


def test_everything_inside_a_group_stands_two_spaces_in() -> None:
    assert EUROPE.lines() == [
        "Europe",
        "  France",
        "    Paris",
        "      Montmartre",
        "      Bercy",
        "    Lyon",
        "  Malta",
    ]


def test_an_empty_group_has_only_itself() -> None:
    empty = Group("app", ())
    assert empty.has("app")
    assert not empty.has("slow")
    assert empty.count() == 1
    assert empty.lines() == ["app"]
