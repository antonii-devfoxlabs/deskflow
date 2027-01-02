"""An email address, and what the desk can do with one."""

from dataclasses import dataclass

from deskflow import rules


@dataclass(frozen=True)
class Email:
    """One email address, checked when it is made. It never changes."""

    text: str

    def __post_init__(self) -> None:
        if not rules.is_address(self.text):
            raise ValueError(f"{self.text} is not an email address")

    def hidden(self) -> str:
        """The first letter only, for a screen that others can read."""
        name, domain = self.text.split("@")
        return f"{name[0]}***@{domain}"
