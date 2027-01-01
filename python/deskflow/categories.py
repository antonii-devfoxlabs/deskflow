"""The categories of every team, and two questions we ask about them."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Group:
    """A category with more categories inside it."""

    name: str
    inside: tuple[Category, ...]
    # Nobody chooses it any more, but old tickets still have it.
    retired: bool = False


# A category is only a name, or it is a group.
type Category = str | Group

UPLOAD = Group("upload", ("photo", "video"))
CRASH = Group("crash", ("startup", UPLOAD))

TEAMS: dict[str, tuple[Category, ...]] = {
    "Billing": (
        Group("payments", ("refund", Group("receipt", (), retired=True))),
        Group("plans", ("upgrade", "cancel")),
    ),
    "Technical": (
        Group("account", ("login", "password")),
        Group("app", (CRASH, "slow")),
    ),
}


def has(category: Category, name: str) -> bool:
    """Is it the name of this category, or of one inside it?"""
    if isinstance(category, str):
        return category == name
    if category.name == name:
        return True
    return any(has(part, name) for part in category.inside)


def count(category: Category) -> int:
    """How many categories can an agent choose here?"""
    if isinstance(category, str):
        return 1
    return 1 + sum(count(part) for part in category.inside)
