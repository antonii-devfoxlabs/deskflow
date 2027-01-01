"""Every kind of category answers the same five questions."""

from collections import Counter

from deskflow.tree import Codes, Group, Retired, Single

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


def test_codes_are_one_line_for_many_categories() -> None:
    codes = Codes("E", 12)
    for name in ["E1", "E9", "E12"]:
        assert codes.has(name), name
    for name in ["E", "E0", "E13", "E07", "F1"]:
        assert not codes.has(name), name
    assert codes.count() == 12
    assert codes.lines() == ["E1 to E12"]


def test_the_longest_name_is_found_on_every_level() -> None:
    assert EUROPE.longest() == len("Montmartre")
    assert Retired("a long old name").longest() == 0
    assert Codes("E", 12).longest() == 3


def test_every_category_has_a_row_with_its_tickets() -> None:
    numbers = Counter({"Bercy": 2, "E2": 1})
    assert PARIS.rows(numbers, 10) == [
        "Paris",
        "Montmartre  0",
        "Bercy       2",
    ]
    assert Retired("Gaul").rows(numbers, 10) == []
    assert Codes("E", 2).rows(numbers, 3) == ["E1   0", "E2   1"]


def test_a_group_gives_its_own_name_then_the_names_inside_it() -> None:
    assert list(EUROPE) == [
        "Europe",
        "France",
        "Paris",
        "Montmartre",
        "Bercy",
        "Lyon",
        "Malta",
    ]


def test_a_single_category_gives_one_name_a_retired_one_none() -> None:
    assert list(Single("slow")) == ["slow"]
    assert list(Retired("Gaul")) == []


def test_codes_give_every_code() -> None:
    assert list(Codes("E", 3)) == ["E1", "E2", "E3"]
