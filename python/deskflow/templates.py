"""Templates: calls that are ready, all but the customer's address."""

import copy
from typing import Any

from deskflow.checklist import Checklist
from deskflow.desk import Call
from deskflow.errors import DeskError

# No customer has an empty address. So the desk refuses a template, and
# takes only a copy that somebody gave an address.
TEMPLATES = {
    "password": Call(
        "",
        "I forgot my password",
        "password",
        "normal",
        Checklist(
            ["Ask for the name", "Send the link", "Wait for the answer"]
        ),
    ),
    "crash": Call(
        "",
        "The app crashes",
        "crash",
        "high",
        Checklist(
            [
                "Ask for the error",
                "Tell the developers",
                "Call back in an hour",
            ]
        ),
    ),
    "refund": Call(
        "",
        "I want my money back",
        "refund",
        "normal",
        Checklist(["Ask for the order number", "Send the money back"]),
    ),
}


def find(name: str) -> Call:
    """The template with this name."""
    if name not in TEMPLATES:
        raise DeskError(f"no template is called {name}")
    return TEMPLATES[name]


def clone(template: Call, email: str) -> Call:
    """The same call for this customer; the template stays as it is."""
    return copy.replace(template, email=email, steps=template.steps.clone())


def like(ticket: dict[str, Any]) -> Call:
    """A template made from a ticket: what it asks for, nothing else."""
    subject, category = ticket["subject"], ticket["category"]
    return Call("", subject, category, ticket["priority"], Checklist([]))
