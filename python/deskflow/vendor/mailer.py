"""The mail provider's SDK, version 2. No email leaves: see the outbox."""

from typing import Any

# Every email the provider was handed, by any Mailer, oldest first.
outbox: list[dict[str, Any]] = []


class Refused(Exception):
    """The provider does not take this email."""


class Mailer:
    def __init__(self, account: str) -> None:
        self.account = account

    def send(
        self, sender: str, to: list[str], subject: str, text: str
    ) -> None:
        for address in to:
            if "@" not in address:
                raise Refused(f"{address} is not an address")
        outbox.append(
            {"from": sender, "to": to, "subject": subject, "text": text}
        )
