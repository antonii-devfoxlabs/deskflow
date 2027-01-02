"""Who hears of a late ticket, tested without a desk."""

from deskflow import bosses


def test_the_later_it_is_the_higher_it_goes() -> None:
    names = [bosses.helper(late) for late in [0, 1, 2, 100]]
    assert names == ["Frida", "Frida", "Theo", "Theo"]
