"""An email address, and what the desk can do with one."""

import re
from dataclasses import dataclass


@dataclass(frozen=True)
class Email:
    """One email address, checked when it is made. It never changes."""

    text: str

    def __post_init__(self) -> None:
        # One @ with something on both sides, and no space.
        if re.fullmatch(r"[^@\s]+@[^@\s]+", self.text) is None:
            raise ValueError(f"{self.text} is not an email address")

    def hidden(self) -> str:
        """The first letter only, for a screen that others can read."""
        name, domain = self.text.split("@")
        return f"{name[0]}***@{domain}"
