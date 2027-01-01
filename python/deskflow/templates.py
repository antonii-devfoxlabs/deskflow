"""Templates: calls that are ready, all but the customer's address."""

from dataclasses import replace
from typing import Any

from deskflow.desk import Call, DeskError

# No customer has an empty address. So the desk refuses a template, and
# takes only a copy that somebody gave an address.
TEMPLATES = {
    "password": Call("", "I forgot my password", "password", "normal"),
    "crash": Call("", "The app crashes", "crash", "high"),
    "refund": Call("", "I want my money back", "refund", "normal"),
}


def find(name: str) -> Call:
    """The template with this name."""
    if name not in TEMPLATES:
        raise DeskError(f"no template is called {name}")
    return TEMPLATES[name]


def copy(template: Call, email: str) -> Call:
    """The same call for this customer; the template stays as it is."""
    return replace(template, email=email)


def like(ticket: dict[str, Any]) -> Call:
    """A template made from a ticket: what it asks, and nothing else."""
    return Call("", ticket["subject"], ticket["category"], ticket["priority"])
