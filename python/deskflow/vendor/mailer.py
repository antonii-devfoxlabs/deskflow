"""The mail provider's SDK, version 2. No email leaves: see the outbox."""

from typing import Any

# Every email the provider was handed, by any Mailer, oldest first.
outbox: list[dict[str, Any]] = []


class Mailer:
    def __init__(self, account: str) -> None:
        self.account = account

    def send(
        self, sender: str, to: list[str], subject: str, text: str
    ) -> None:
        outbox.append(
            {"from": sender, "to": to, "subject": subject, "text": text}
        )
