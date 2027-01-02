"""An email address, and what the desk can do with one."""

import re
from dataclasses import dataclass


@dataclass(frozen=True)
class Email:
    """One email address. Two of them with one text are equal.

    The text is always in small letters: here, a capital letter makes no
    other address.
    """

    text: str

    def __post_init__(self) -> None:
        # One @ with something on both sides, and no space.
        if re.fullmatch(r"[^@\s]+@[^@\s]+", self.text) is None:
            raise ValueError(f"{self.text} is not an email address")
        # Nobody may assign to a frozen object, so this is the one way.
        object.__setattr__(self, "text", self.text.lower())

    def hidden(self) -> str:
        """The first letter only, for a screen that others can read."""
        name, domain = self.text.split("@")
        return f"{name[0]}***@{domain}"
