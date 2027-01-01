"""Where each person wants to hear from the desk."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Contact:
    """One channel, and the person's address there."""

    channel: str
    to: str


# Whoever is not on this list gets an email.
CONTACTS = {
    "ada@example.com": Contact("chat", "@ada"),
    "ben@example.com": Contact("sms", "+44 7700 900456"),
    "grace@example.com": Contact("push", "phone-17"),
}


def find(email: str) -> Contact:
    """How to reach the person with this email address."""
    return CONTACTS.get(email, Contact("email", email))
